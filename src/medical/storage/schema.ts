/**
 * MedApp owns its own schema. No inherited Skulpt tables or migration history.
 * All foreign keys use profile scope; relationships never delete their targets.
 * The first migration covers archive identity and metadata, not treatment scheduling.
 */
export const APPLICATION_ID = 0x4d454441;
export const SCHEMA_VERSION = 1;

export const INITIAL_SCHEMA = `
CREATE TABLE patient_profiles (
    id TEXT PRIMARY KEY NOT NULL,
    display_name TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
);

CREATE TABLE practitioners (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL REFERENCES patient_profiles(id),
    name TEXT,
    contact TEXT,
    note TEXT,
    UNIQUE (profile_id, id)
);

CREATE TABLE organizations (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL REFERENCES patient_profiles(id),
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    kind TEXT,
    contact TEXT,
    note TEXT,
    UNIQUE (profile_id, id)
);

CREATE TABLE practitioner_specialties (
    profile_id TEXT NOT NULL,
    practitioner_id TEXT NOT NULL,
    specialty TEXT NOT NULL CHECK (length(trim(specialty)) > 0),
    PRIMARY KEY (profile_id, practitioner_id, specialty),
    FOREIGN KEY (profile_id, practitioner_id)
        REFERENCES practitioners(profile_id, id)
);

CREATE TABLE practitioner_organizations (
    profile_id TEXT NOT NULL,
    practitioner_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,
    PRIMARY KEY (profile_id, practitioner_id, organization_id),
    FOREIGN KEY (profile_id, practitioner_id)
        REFERENCES practitioners(profile_id, id),
    FOREIGN KEY (profile_id, organization_id)
        REFERENCES organizations(profile_id, id)
);

CREATE TABLE medical_events (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL REFERENCES patient_profiles(id),
    kind TEXT NOT NULL CHECK (kind IN (
        'visit', 'laboratory', 'diagnostic', 'procedure', 'hospitalization',
        'surgery', 'vaccination', 'preventive', 'other'
    )),
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    status TEXT NOT NULL CHECK (status IN (
        'planned', 'completed', 'cancelled', 'unknown'
    )),
    event_date TEXT,
    date_precision TEXT NOT NULL CHECK (date_precision IN ('day', 'month', 'year', 'unknown')),
    planned_at INTEGER,
    actual_start_at INTEGER,
    actual_end_at INTEGER,
    time_zone TEXT,
    note TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    CHECK (
        (date_precision = 'unknown' AND event_date IS NULL)
        OR (date_precision = 'day' AND event_date IS NOT NULL AND length(event_date) = 10)
        OR (date_precision = 'month' AND event_date IS NOT NULL AND length(event_date) = 7)
        OR (date_precision = 'year' AND event_date IS NOT NULL AND length(event_date) = 4)
    ),
    CHECK (
        actual_end_at IS NULL OR
        (actual_start_at IS NOT NULL AND actual_end_at >= actual_start_at)
    ),
    UNIQUE (profile_id, id)
);
CREATE INDEX events_by_date ON medical_events(profile_id, event_date, id);
CREATE INDEX events_by_status ON medical_events(profile_id, status, planned_at);

CREATE TABLE event_practitioners (
    profile_id TEXT NOT NULL,
    event_id TEXT NOT NULL,
    practitioner_id TEXT NOT NULL,
    PRIMARY KEY (profile_id, event_id, practitioner_id),
    FOREIGN KEY (profile_id, event_id)
        REFERENCES medical_events(profile_id, id),
    FOREIGN KEY (profile_id, practitioner_id)
        REFERENCES practitioners(profile_id, id)
);
CREATE INDEX practitioner_events ON event_practitioners(profile_id, practitioner_id);

CREATE TABLE event_organizations (
    profile_id TEXT NOT NULL,
    event_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,
    PRIMARY KEY (profile_id, event_id, organization_id),
    FOREIGN KEY (profile_id, event_id)
        REFERENCES medical_events(profile_id, id),
    FOREIGN KEY (profile_id, organization_id)
        REFERENCES organizations(profile_id, id)
);
CREATE INDEX organization_events ON event_organizations(profile_id, organization_id);

-- Only encrypted, committed blobs belong here. Paths are generated storage tokens,
-- never imported absolute filenames or user-provided paths.
CREATE TABLE file_blobs (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL REFERENCES patient_profiles(id),
    sha256 TEXT NOT NULL CHECK (
        length(sha256) = 64 AND sha256 NOT GLOB '*[^0-9a-f]*'
    ),
    mime TEXT NOT NULL CHECK (length(trim(mime)) > 0),
    byte_size INTEGER NOT NULL CHECK (byte_size >= 0),
    storage_key TEXT NOT NULL UNIQUE CHECK (
        length(storage_key) = 32 AND storage_key NOT GLOB '*[^0-9a-f]*'
    ),
    format_version INTEGER NOT NULL CHECK (format_version > 0),
    UNIQUE (profile_id, id)
);
CREATE INDEX blobs_by_hash ON file_blobs(profile_id, sha256);

CREATE TABLE documents (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL REFERENCES patient_profiles(id),
    original_blob_id TEXT NOT NULL,
    title TEXT NOT NULL CHECK (length(trim(title)) > 0),
    kind TEXT NOT NULL CHECK (length(trim(kind)) > 0),
    document_date TEXT,
    date_precision TEXT NOT NULL CHECK (date_precision IN ('day', 'month', 'year', 'unknown')),
    provenance TEXT NOT NULL CHECK (provenance IN (
        'clinician_reported', 'self_reported', 'imported_unverified', 'other'
    )),
    imported_at INTEGER NOT NULL,
    note TEXT,
    UNIQUE (profile_id, id),
    FOREIGN KEY (profile_id, original_blob_id) REFERENCES file_blobs(profile_id, id),
    CHECK (
        (date_precision = 'unknown' AND document_date IS NULL)
        OR (date_precision = 'day' AND document_date IS NOT NULL AND length(document_date) = 10)
        OR (date_precision = 'month' AND document_date IS NOT NULL AND length(document_date) = 7)
        OR (date_precision = 'year' AND document_date IS NOT NULL AND length(document_date) = 4)
    )
);
CREATE INDEX documents_by_date ON documents(profile_id, document_date, id);
CREATE INDEX documents_by_blob ON documents(profile_id, original_blob_id);

CREATE TRIGGER documents_keep_original
BEFORE UPDATE OF original_blob_id, profile_id ON documents
WHEN NEW.original_blob_id <> OLD.original_blob_id OR NEW.profile_id <> OLD.profile_id
BEGIN
    SELECT RAISE(ABORT, 'Original document reference is immutable');
END;

CREATE TRIGGER blobs_immutable
BEFORE UPDATE ON file_blobs
BEGIN
    SELECT RAISE(ABORT, 'Committed blob metadata is immutable');
END;

CREATE TABLE document_derivatives (
    profile_id TEXT NOT NULL,
    document_id TEXT NOT NULL,
    blob_id TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (length(trim(kind)) > 0),
    created_at INTEGER NOT NULL,
    PRIMARY KEY (profile_id, document_id, blob_id),
    FOREIGN KEY (profile_id, document_id) REFERENCES documents(profile_id, id),
    FOREIGN KEY (profile_id, blob_id) REFERENCES file_blobs(profile_id, id)
);

CREATE TABLE event_documents (
    profile_id TEXT NOT NULL,
    event_id TEXT NOT NULL,
    document_id TEXT NOT NULL,
    PRIMARY KEY (profile_id, event_id, document_id),
    FOREIGN KEY (profile_id, event_id) REFERENCES medical_events(profile_id, id),
    FOREIGN KEY (profile_id, document_id) REFERENCES documents(profile_id, id)
);
CREATE INDEX document_events ON event_documents(profile_id, document_id);

CREATE TABLE document_practitioners (
    profile_id TEXT NOT NULL,
    document_id TEXT NOT NULL,
    practitioner_id TEXT NOT NULL,
    PRIMARY KEY (profile_id, document_id, practitioner_id),
    FOREIGN KEY (profile_id, document_id) REFERENCES documents(profile_id, id),
    FOREIGN KEY (profile_id, practitioner_id) REFERENCES practitioners(profile_id, id)
);

CREATE TABLE document_organizations (
    profile_id TEXT NOT NULL,
    document_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,
    PRIMARY KEY (profile_id, document_id, organization_id),
    FOREIGN KEY (profile_id, document_id) REFERENCES documents(profile_id, id),
    FOREIGN KEY (profile_id, organization_id) REFERENCES organizations(profile_id, id)
);

CREATE TABLE event_relations (
    profile_id TEXT NOT NULL,
    from_event_id TEXT NOT NULL,
    to_event_id TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (length(trim(kind)) > 0),
    PRIMARY KEY (profile_id, from_event_id, to_event_id, kind),
    FOREIGN KEY (profile_id, from_event_id) REFERENCES medical_events(profile_id, id),
    FOREIGN KEY (profile_id, to_event_id) REFERENCES medical_events(profile_id, id),
    CHECK (from_event_id <> to_event_id)
);

CREATE TABLE collections (
    id TEXT PRIMARY KEY NOT NULL,
    profile_id TEXT NOT NULL REFERENCES patient_profiles(id),
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    note TEXT,
    UNIQUE (profile_id, id)
);

CREATE TABLE collection_events (
    profile_id TEXT NOT NULL,
    collection_id TEXT NOT NULL,
    event_id TEXT NOT NULL,
    PRIMARY KEY (profile_id, collection_id, event_id),
    FOREIGN KEY (profile_id, collection_id) REFERENCES collections(profile_id, id),
    FOREIGN KEY (profile_id, event_id) REFERENCES medical_events(profile_id, id)
);

CREATE TABLE collection_documents (
    profile_id TEXT NOT NULL,
    collection_id TEXT NOT NULL,
    document_id TEXT NOT NULL,
    PRIMARY KEY (profile_id, collection_id, document_id),
    FOREIGN KEY (profile_id, collection_id) REFERENCES collections(profile_id, id),
    FOREIGN KEY (profile_id, document_id) REFERENCES documents(profile_id, id)
);
`;
