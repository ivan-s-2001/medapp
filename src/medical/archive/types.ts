export type MedicalDate =
    | { precision: 'unknown'; value: null }
    | { precision: 'year' | 'month' | 'day'; value: string };

export type MedicalEventKind =
    | 'visit'
    | 'laboratory'
    | 'diagnostic'
    | 'procedure'
    | 'hospitalization'
    | 'surgery'
    | 'vaccination'
    | 'preventive'
    | 'other';

export type MedicalEventStatus = 'planned' | 'completed' | 'cancelled' | 'unknown';

export interface MedicalEvent {
    id: string;
    profileId: string;
    kind: MedicalEventKind;
    title: string;
    status: MedicalEventStatus;
    date: MedicalDate;
    plannedAt: number | null;
    actualStartAt: number | null;
    actualEndAt: number | null;
    timeZone: string | null;
    note: string | null;
    createdAt: number;
    updatedAt: number;
}

export interface ArchiveEventSummary extends MedicalEvent {
    documentCount: number;
}
