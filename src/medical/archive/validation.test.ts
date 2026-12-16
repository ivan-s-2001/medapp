import { validateMedicalDate, validateId } from './validation';

describe('medical dates and identifiers', () => {
    it('retains the declared precision without inventing a day', () => {
        expect(() => validateMedicalDate({ precision: 'unknown', value: null })).not.toThrow();
        expect(() => validateMedicalDate({ precision: 'year', value: '2025' })).not.toThrow();
        expect(() => validateMedicalDate({ precision: 'month', value: '2025-02' })).not.toThrow();
    });

    it('validates actual civil dates, including leap years', () => {
        expect(() => validateMedicalDate({ precision: 'day', value: '2024-02-29' })).not.toThrow();
        expect(() => validateMedicalDate({ precision: 'day', value: '2025-02-29' })).toThrow();
        expect(() => validateMedicalDate({ precision: 'day', value: '2026-04-31' })).toThrow();
        expect(() => validateMedicalDate({ precision: 'month', value: '2026-13' })).toThrow();
    });

    it('accepts stable canonical IDs, not paths or names', () => {
        expect(() => validateId('00000000-0000-4000-8000-000000000001')).not.toThrow();
        expect(() => validateId('../secret')).toThrow();
    });
});
