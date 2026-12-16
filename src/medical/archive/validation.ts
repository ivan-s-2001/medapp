import type { MedicalDate } from './types';

export function validateMedicalDate(date: MedicalDate): void {
    if (date.precision === 'unknown') {
        if (date.value !== null) throw new Error('Invalid medical date');
        return;
    }
    const value = date.value;
    const pattern = {
        year: /^\d{4}$/,
        month: /^\d{4}-\d{2}$/,
        day: /^\d{4}-\d{2}-\d{2}$/,
    }[date.precision];

    if (!pattern?.test(value)) throw new Error('Invalid medical date');
    const [year, month = 1, day = 1] = value.split('-').map(Number);
    if (year < 1 || month < 1 || month > 12 || day < 1) throw new Error('Invalid medical date');
    const check = new Date(0);
    check.setUTCFullYear(year, month - 1, day);
    if (
        check.getUTCFullYear() !== year ||
        check.getUTCMonth() !== month - 1 ||
        check.getUTCDate() !== day
    ) {
        throw new Error('Invalid medical date');
    }
}

export function validateId(id: string): void {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)) {
        throw new Error('Invalid record ID');
    }
}

export function validateTimestamp(value: number | null): void {
    if (value !== null && (!Number.isSafeInteger(value) || Math.abs(value) > 8.64e15)) {
        throw new Error('Invalid timestamp');
    }
}
