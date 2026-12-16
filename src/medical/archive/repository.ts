import type { SqlConnection } from '../storage/connection';
import type { ArchiveEventSummary, MedicalEvent } from './types';
import { validateId, validateMedicalDate, validateTimestamp } from './validation';

type EventRow = {
    id: string;
    profile_id: string;
    kind: MedicalEvent['kind'];
    title: string;
    status: MedicalEvent['status'];
    event_date: string | null;
    date_precision: MedicalEvent['date']['precision'];
    planned_at: number | null;
    actual_start_at: number | null;
    actual_end_at: number | null;
    time_zone: string | null;
    note: string | null;
    created_at: number;
    updated_at: number;
    document_count: number;
};

function mapEvent(row: EventRow): ArchiveEventSummary {
    const date =
        row.date_precision === 'unknown'
            ? ({ precision: 'unknown', value: null } as const)
            : { precision: row.date_precision, value: row.event_date ?? '' };
    validateMedicalDate(date);
    return {
        id: row.id,
        profileId: row.profile_id,
        kind: row.kind,
        title: row.title,
        status: row.status,
        date,
        plannedAt: row.planned_at,
        actualStartAt: row.actual_start_at,
        actualEndAt: row.actual_end_at,
        timeZone: row.time_zone,
        note: row.note,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        documentCount: row.document_count,
    };
}

/** All operations are scoped to one profile. No UI or network imports. */
export class ArchiveRepository {
    constructor(
        private readonly db: SqlConnection,
        private readonly profileId: string,
    ) {
        validateId(profileId);
    }

    async createProfile(displayName: string | null, now: number): Promise<void> {
        validateTimestamp(now);
        await this.db.run(
            'INSERT INTO patient_profiles (id, display_name, created_at, updated_at) VALUES (?, ?, ?, ?)',
            [this.profileId, displayName?.trim() || null, now, now],
        );
    }

    async createEvent(event: Omit<MedicalEvent, 'profileId'>): Promise<void> {
        validateId(event.id);
        validateMedicalDate(event.date);
        if (!event.title.trim()) throw new Error('Missing event title');
        for (const time of [
            event.plannedAt,
            event.actualStartAt,
            event.actualEndAt,
            event.createdAt,
            event.updatedAt,
        ]) {
            validateTimestamp(time);
        }
        if (event.updatedAt < event.createdAt) throw new Error('Invalid update timestamp');
        await this.db.run(
            `INSERT INTO medical_events (
                id, profile_id, kind, title, status, event_date, date_precision,
                planned_at, actual_start_at, actual_end_at, time_zone, note,
                created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                event.id,
                this.profileId,
                event.kind,
                event.title.trim(),
                event.status,
                event.date.value,
                event.date.precision,
                event.plannedAt,
                event.actualStartAt,
                event.actualEndAt,
                event.timeZone,
                event.note,
                event.createdAt,
                event.updatedAt,
            ],
        );
    }

    async listEvents(): Promise<ArchiveEventSummary[]> {
        const rows = await this.db.all<EventRow>(
            `SELECT e.*, (
                SELECT count(*) FROM event_documents d
                WHERE d.profile_id = e.profile_id AND d.event_id = e.id
            ) AS document_count
            FROM medical_events e
            WHERE e.profile_id = ?
            ORDER BY e.event_date IS NULL, e.event_date DESC, e.id`,
            [this.profileId],
        );
        return rows.map(mapEvent);
    }

    async linkDocument(eventId: string, documentId: string): Promise<void> {
        validateId(eventId);
        validateId(documentId);
        await this.db.run(
            `INSERT INTO event_documents (profile_id, event_id, document_id) VALUES (?, ?, ?)
             ON CONFLICT (profile_id, event_id, document_id) DO NOTHING`,
            [this.profileId, eventId, documentId],
        );
    }

    async unlinkDocument(eventId: string, documentId: string): Promise<void> {
        validateId(eventId);
        validateId(documentId);
        await this.db.run(
            'DELETE FROM event_documents WHERE profile_id = ? AND event_id = ? AND document_id = ?',
            [this.profileId, eventId, documentId],
        );
    }
}
