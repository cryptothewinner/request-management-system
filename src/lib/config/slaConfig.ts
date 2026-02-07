
import { addMinutes, isWeekend, isWithinInterval, setHours, setMinutes, startOfDay, addDays, getDay, differenceInMinutes, isBefore, isAfter, max, min } from 'date-fns';

export type CalendarId = 'CAL_247' | 'CAL_TR_BIZ';

export interface TicketSLA {
    createdAt: string; // ISO
    responseTargetDate: string; // ISO
    resolutionTargetDate: string; // ISO

    firstResponseAt?: string;
    resolutionProposedAt?: string;
    closedAt?: string;

    timeWaitingOnCustomer: number; // Minutes
    timeWaitingOnSupport: number; // Minutes

    lastStatusChange: string; // ISO
    calendarId: CalendarId;
}

// Configuration: Priority -> Minutes
// 1=Critical, 2=High, 3=Medium, 4=Low
const SLA_TARGETS = {
    '1': { response: 15, resolution: 4 * 60 },      // 15 min response, 4 hours resolution
    '2': { response: 60, resolution: 8 * 60 },      // 1 hour response, 1 day resolution
    '3': { response: 4 * 60, resolution: 3 * 8 * 60 }, // 4 hours response, 3 days resolution
    '4': { response: 8 * 60, resolution: 5 * 8 * 60 }  // 1 day response, 5 days resolution
};

// Status Categories for Timer
export const SLA_STATUS_BUCKETS = {
    SUPPORT: ['E0001', 'E0002', 'E0003'], // Açık, İşlemde, Test
    CUSTOMER: ['E0005', 'E0007'],         // Müşteri Cevap, Kullanıcı Onay
    PAUSED: ['E0006', 'E0008']            // Askıda, İptal (Süre işlemez)
};

export function getCalendarForTicketType(type: string): CalendarId {
    // 01=Incident (Arıza), 02=CR (Değişiklik)
    return (type === '01' || type === 'ZINC') ? 'CAL_247' : 'CAL_TR_BIZ';
}

export function getSlaTargets(priority: string) {
    return SLA_TARGETS[priority as keyof typeof SLA_TARGETS] || SLA_TARGETS['3'];
}

// ---------------------------------------------------------------------------
// Time Calculation Logic
// ---------------------------------------------------------------------------

const WORK_START = 9; // 09:00
const WORK_END = 18;  // 18:00

function isWorkingTime(date: Date, calendar: CalendarId): boolean {
    if (calendar === 'CAL_247') return true;

    if (isWeekend(date)) return false;
    const hours = date.getHours();
    return hours >= WORK_START && hours < WORK_END;
}

// Add minutes respecting the calendar
export function addBusinessMinutes(startDate: Date, minutesToAdd: number, calendar: CalendarId): Date {
    if (calendar === 'CAL_247') {
        return addMinutes(startDate, minutesToAdd);
    }

    let remaining = minutesToAdd;
    let current = new Date(startDate);

    // Safety break
    let loops = 0;
    while (remaining > 0 && loops < 10000) {
        loops++;

        // If current is outside working hours, jump to next start
        if (!isWorkingTime(current, calendar)) {
            current = jumpToNextWorkingStart(current);
            continue;
        }

        // Calculate minutes left in current work day
        const todayEnd = setMinutes(setHours(current, WORK_END), 0);
        const minsToDayEnd = differenceInMinutes(todayEnd, current);

        if (minsToDayEnd > remaining) {
            return addMinutes(current, remaining);
        } else {
            remaining -= minsToDayEnd;
            current = jumpToNextWorkingStart(todayEnd);
        }
    }
    return current;
}

function jumpToNextWorkingStart(date: Date): Date {
    let next = new Date(date);

    // If it's before 09:00, just set to 09:00 same day
    if (next.getHours() < WORK_START) {
        return setMinutes(setHours(next, WORK_START), 0);
    }

    // Otherwise move to next day 09:00
    // (This also handles if it's currently > 18:00)
    next = addDays(next, 1);
    next = setMinutes(setHours(next, WORK_START), 0);

    // Skip weekends
    while (isWeekend(next)) {
        next = addDays(next, 1);
    }

    return next;
}

// Calculate business minutes between two dates
export function calculateBusinessDuration(start: Date, end: Date, calendar: CalendarId): number {
    if (isBefore(end, start)) return 0;
    if (calendar === 'CAL_247') return differenceInMinutes(end, start);

    let totalMinutes = 0;
    let current = new Date(start);

    // Move start to working time if needed
    if (!isWorkingTime(current, calendar)) {
        current = jumpToNextWorkingStart(current);
    }
    // If start moved past end, return 0
    if (isAfter(current, end)) return 0;

    let loops = 0;
    while (isBefore(current, end) && loops < 10000) {
        loops++;

        const todayEnd = setMinutes(setHours(current, WORK_END), 0);

        // Check if end is today (or before today's work end)
        if (isBefore(end, todayEnd)) {
            totalMinutes += differenceInMinutes(end, current);
            break;
        } else {
            // Add rest of day
            totalMinutes += differenceInMinutes(todayEnd, current);
            current = jumpToNextWorkingStart(todayEnd);
        }
    }

    return totalMinutes;
}

// UI Helper
export function getSLAStatusLabel(dueDate: string, isResolved: boolean) {
    if (isResolved) return { text: 'Tamamlandı', color: 'green' };

    const now = new Date();
    const due = new Date(dueDate);

    if (isAfter(now, due)) return { text: 'Süre Aşıldı', color: 'red' };

    const diffHours = differenceInMinutes(due, now) / 60;
    if (diffHours < 2) return { text: 'Riskli', color: 'orange' };

    return { text: 'Normal', color: 'green' };
}
