import type { CivilDate, Occurrence, OrderVersion, Period, Schedule } from './types';

const DAY_MS = 86_400_000;

function dayNumber(value: CivilDate): number {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        throw new Error('Invalid civil date');
    }
    const [year, month, day] = value.split('-').map(Number);
    const ms = Date.UTC(year, month - 1, day);
    if (year < 1900 || year > 9998 || new Date(ms).toISOString().slice(0, 10) !== value) {
        throw new Error('Invalid civil date');
    }
    return ms / DAY_MS;
}

function dateOf(day: number): CivilDate {
    return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

function integer(value: number, min: number, max: number): void {
    if (!Number.isSafeInteger(value) || value < min || value > max) {
        throw new Error('Invalid schedule integer');
    }
}

function unique(ids: string[]): void {
    if (ids.some((id) => !id.trim()) || new Set(ids).size !== ids.length) {
        throw new Error('Duplicate or empty identifier');
    }
}

function validateSchedule(schedule: Schedule): void {
    unique(schedule.slots.map((slot) => slot.id));
    const { repeat } = schedule;
    if (repeat.kind !== 'none' && repeat.kind !== 'asNeeded' && !schedule.slots.length) {
        throw new Error('A planned schedule requires at least one slot');
    }
    for (const slot of schedule.slots) {
        if (slot.time !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.time)) {
            throw new Error('Invalid wall-clock time');
        }
        if (
            slot.quantity &&
            (!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(slot.quantity.value) ||
                !/[1-9]/.test(slot.quantity.value) ||
                !slot.quantity.unit.trim())
        ) {
            throw new Error('Invalid quantity');
        }
    }
    switch (repeat.kind) {
        case 'weekdays':
            if (!repeat.days.length || new Set(repeat.days).size !== repeat.days.length) {
                throw new Error('Invalid weekdays');
            }
            repeat.days.forEach((day) => integer(day, 0, 6));
            break;
        case 'interval':
            integer(repeat.everyDays, 1, 3660);
            break;
        case 'cycle':
            integer(repeat.activeDays, 1, 3660);
            integer(repeat.breakDays, 1, 3660);
            break;
        case 'dates':
            repeat.dates.forEach(dayNumber);
            if (new Set(repeat.dates).size !== repeat.dates.length) {
                throw new Error('Duplicate explicit date');
            }
            break;
    }
}

function validatePeriod(period: Period): void {
    dayNumber(period.start);
    if (period.annual && !period.duration) {
        throw new Error('An annual course must have a finite duration');
    }
    if (period.duration) {
        const max = period.duration.unit === 'months' ? (period.annual ? 12 : 1200) : period.annual ? 365 : 36600;
        integer(period.duration.count, 1, max);
    }
    validateSchedule(period.schedule);
    const phases = [...(period.phases ?? [])].sort((a, b) => a.fromDay - b.fromDay);
    unique(phases.map((phase) => phase.id));
    let end = 0;
    for (const phase of phases) {
        integer(phase.fromDay, 0, 36600);
        integer(phase.untilDay, phase.fromDay + 1, 36600);
        if (phase.fromDay < end) throw new Error('Overlapping phases');
        end = phase.untilDay;
        validateSchedule(phase.schedule);
    }
}

/** Month arithmetic clamps to the last existing day of the destination month. */
function endOfCourse(period: Period, start: number): number {
    if (!period.duration) return Infinity;
    if (period.duration.unit === 'days') return start + period.duration.count;
    const date = new Date(start * DAY_MS);
    const first = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + period.duration.count, 1));
    const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0));
    return Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(date.getUTCDate(), last.getUTCDate())) / DAY_MS;
}

function startsFor(period: Period, first: number, last: number): number[] {
    const original = dayNumber(period.start);
    if (!period.annual) return [original];
    const startYear = Math.max(Number(period.start.slice(0, 4)), Number(dateOf(first).slice(0, 4)) - 1);
    const endYear = Number(dateOf(last).slice(0, 4));
    const starts: number[] = [];
    for (let year = startYear; year <= endYear; year++) {
        const date = String(year) + period.start.slice(4);
        // A February 29 anniversary has no occurrence in a non-leap year.
        try {
            starts.push(dayNumber(date));
        } catch {
            continue;
        }
    }
    return starts;
}

function matches(schedule: Schedule, date: CivilDate, day: number, offset: number): boolean {
    const { repeat } = schedule;
    switch (repeat.kind) {
        case 'daily':
            return true;
        case 'weekdays':
            return repeat.days.includes(new Date(day * DAY_MS).getUTCDay());
        case 'interval':
            return offset % repeat.everyDays === 0;
        case 'cycle':
            return offset % (repeat.activeDays + repeat.breakDays) < repeat.activeDays;
        case 'dates':
            return repeat.dates.includes(date);
        case 'none':
        case 'asNeeded':
            return false;
    }
}

/**
 * Expand a bounded inclusive window of dates for one immutable order version.
 * The output represents planned actions, never actual administration.
 * Overlapping courses are rejected rather than silently doubling medication.
 */
export function expandSchedule(
    version: OrderVersion,
    from: CivilDate,
    through: CivilDate,
): Occurrence[] {
    unique([version.orderId]);
    unique([version.versionId]);
    unique(version.periods.map((period) => period.id));
    const first = dayNumber(from);
    const last = dayNumber(through);
    const validFrom = dayNumber(version.validFrom);
    const validUntil = version.validUntil === null ? Infinity : dayNumber(version.validUntil);
    if (validUntil <= validFrom) throw new Error('Invalid version validity');
    integer(last - first, 0, 3660);
    version.periods.forEach(validatePeriod);

    const courses = version.periods.flatMap((period) =>
        startsFor(period, first, last).map((start) => ({
            period,
            start,
            end: endOfCourse(period, start),
        })),
    );
    const result: Occurrence[] = [];
    for (let day = Math.max(first, validFrom); day <= last && day < validUntil; day++) {
        const active = courses.filter((course) => day >= course.start && day < course.end);
        if (active.length > 1) throw new Error('Overlapping courses');
        const course = active[0];
        if (!course) continue;

        const date = dateOf(day);
        const offset = day - course.start;
        const phase = course.period.phases?.find((item) => offset >= item.fromDay && offset < item.untilDay);
        // A gap in an explicitly phased course is a break, not the default schedule.
        if (course.period.phases?.length && !phase) continue;
        const schedule = phase?.schedule ?? course.period.schedule;
        if (!matches(schedule, date, day, offset - (phase?.fromDay ?? 0))) continue;

        for (const slot of schedule.slots) {
            const courseStart = dateOf(course.start);
            result.push({
                id: JSON.stringify([version.orderId, version.versionId, course.period.id, courseStart, phase?.id ?? null, date, slot.id]),
                orderId: version.orderId,
                versionId: version.versionId,
                periodId: course.period.id,
                courseStart,
                phaseId: phase?.id ?? null,
                date,
                slot: { ...slot, quantity: slot.quantity ? { ...slot.quantity } : undefined },
            });
        }
    }
    return result.sort((a, b) => a.date.localeCompare(b.date) || (a.slot.time ?? '99:99').localeCompare(b.slot.time ?? '99:99') || a.id.localeCompare(b.id));
}
