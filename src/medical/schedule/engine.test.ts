import { expandSchedule } from './engine';
import type { OrderVersion, Period, Schedule } from './types';

const daily: Schedule = {
    repeat: { kind: 'daily' },
    slots: [
        { id: 'morning', time: '08:00', quantity: { value: '2', unit: 'tablet' } },
        { id: 'evening', time: '20:00', quantity: { value: '1', unit: 'tablet' } },
    ],
};

const period = (overrides: Partial<Period> = {}): Period => ({
    id: 'winter',
    start: '2026-12-01',
    duration: { unit: 'months', count: 2 },
    annual: true,
    schedule: daily,
    ...overrides,
});

const version = (...periods: Period[]): OrderVersion => ({
    orderId: 'order',
    versionId: 'v1',
    validFrom: '2026-12-01',
    validUntil: null,
    periods,
});

describe('medical civil-date schedule', () => {
    it('keeps individual slot quantities', () => {
        const events = expandSchedule(version(period()), '2026-12-01', '2026-12-01');
        expect(events.map((event) => event.slot.quantity?.value)).toEqual(['2', '1']);
        expect(new Set(events.map((event) => event.id)).size).toBe(2);
    });

    it('supports independent annual winter and summer courses, with no events in breaks', () => {
        const order = version(period(), period({ id: 'summer', start: '2027-06-01' }));
        expect(expandSchedule(order, '2027-01-31', '2027-02-01')).toHaveLength(2);
        expect(expandSchedule(order, '2027-02-01', '2027-05-31')).toHaveLength(0);
        expect(expandSchedule(order, '2027-06-01', '2027-07-31')).toHaveLength(122);
        expect(expandSchedule(order, '2028-01-01', '2028-01-01')).toHaveLength(2);
        expect(expandSchedule(order, '2028-06-01', '2028-06-01')).toHaveLength(2);
    });

    it('does not produce required actions for as-needed medication', () => {
        const schedule: Schedule = { ...daily, repeat: { kind: 'asNeeded' } };
        expect(expandSchedule(version(period({ schedule })), '2026-12-01', '2026-12-31')).toEqual([]);
    });

    it('uses the phase start as the interval anchor and treats gaps as breaks', () => {
        const order = version(
            period({
                annual: false,
                phases: [
                    { id: 'a', fromDay: 0, untilDay: 2, schedule: daily },
                    { id: 'b', fromDay: 4, untilDay: 9, schedule: { ...daily, repeat: { kind: 'interval', everyDays: 2 } } },
                ],
            }),
        );
        const events = expandSchedule(order, '2026-12-01', '2026-12-10');
        expect([...new Set(events.map((event) => event.date))]).toEqual([
            '2026-12-01', '2026-12-02', '2026-12-05', '2026-12-07', '2026-12-09',
        ]);
    });

    it('keeps IDs stable across preview windows and excludes dates outside the version', () => {
        const order = { ...version(period()), validUntil: '2026-12-03' };
        const full = expandSchedule(order, '2026-12-01', '2026-12-08');
        const single = expandSchedule(order, '2026-12-02', '2026-12-02');
        expect(full).toHaveLength(4);
        expect(full.slice(2)).toEqual(single);
    });

    it('rejects overlapping courses instead of doubling planned actions', () => {
        expect(() => expandSchedule(version(period(), period({ id: 'other' })), '2026-12-01', '2026-12-01')).toThrow('Overlapping courses');
    });

    it('clamps a month-long course beginning January 31', () => {
        const order = version(period({ start: '2027-01-31', annual: false, duration: { unit: 'months', count: 1 } }));
        expect(expandSchedule(order, '2027-02-27', '2027-02-28')).toHaveLength(2);
    });

    it('rejects invalid dates and times', () => {
        expect(() => expandSchedule(version(period()), '2026-02-30', '2026-12-01')).toThrow();
        const schedule = { ...daily, slots: [{ id: 'x', time: '25:00' }] };
        expect(() => expandSchedule(version(period({ schedule })), '2026-12-01', '2026-12-01')).toThrow();
    });

    it('handles repeating on/off cycles and restarts the anchor for each course', () => {
        const schedule: Schedule = { ...daily, repeat: { kind: 'cycle', activeDays: 2, breakDays: 2 } };
        const events = expandSchedule(version(period({ schedule })), '2026-12-01', '2026-12-06');
        expect([...new Set(events.map((event) => event.date))]).toEqual(['2026-12-01', '2026-12-02', '2026-12-05', '2026-12-06']);
    });
});
