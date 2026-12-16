/**
 * Medical scheduling uses civil dates and wall-clock times, not UTC instants.
 * The notification adapter resolves the user's time zone separately.
 */
export type CivilDate = string;

export type Slot = {
    id: string;
    time: string | null;
    quantity?: { value: string; unit: string };
    instruction?: string;
};

export type Repeat =
    | { kind: 'daily' }
    | { kind: 'weekdays'; days: number[] }
    | { kind: 'interval'; everyDays: number }
    | { kind: 'cycle'; activeDays: number; breakDays: number }
    | { kind: 'dates'; dates: CivilDate[] }
    | { kind: 'asNeeded' }
    | { kind: 'none' };

export type Schedule = {
    repeat: Repeat;
    slots: Slot[];
};

export type Phase = {
    id: string;
    /** Zero-based days from the start of this course. End is exclusive. */
    fromDay: number;
    untilDay: number;
    schedule: Schedule;
};

export type Period = {
    id: string;
    start: CivilDate;
    duration: { unit: 'days' | 'months'; count: number } | null;
    annual: boolean;
    schedule: Schedule;
    phases?: Phase[];
};

export type OrderVersion = {
    orderId: string;
    versionId: string;
    validFrom: CivilDate;
    /** Exclusive; an absent end means this version is still valid. */
    validUntil: CivilDate | null;
    periods: Period[];
};

export type Occurrence = {
    id: string;
    orderId: string;
    versionId: string;
    periodId: string;
    courseStart: CivilDate;
    phaseId: string | null;
    date: CivilDate;
    slot: Slot;
};
