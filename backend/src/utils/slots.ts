export interface DoctorTimings {
  workingDays: string[];
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  breakStart?: string;
  breakEnd?: string;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTimeString(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Formats YYYY-MM-DD in local time (IST/host local) cleanly.
 */
export function getLocalTodayString(referenceDate = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateOnly(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function formatDbDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function getDayNameForDateString(dateStr: string): string {
  const dt = parseDateOnly(dateStr);
  if (!dt) return '';
  return DAY_NAMES[dt.getUTCDay()];
}

export function generateDoctorSlotsForDate(
  rawTimings: unknown,
  dateStr: string
): string[] {
  const timings = rawTimings as DoctorTimings | null;
  if (!timings || !Array.isArray(timings.workingDays)) return [];

  const dayName = getDayNameForDateString(dateStr);
  if (!timings.workingDays.includes(dayName)) {
    return [];
  }

  const startMins = parseTimeToMinutes(timings.startTime);
  const endMins = parseTimeToMinutes(timings.endTime);
  const duration = Number(timings.slotDurationMinutes) || 30;
  const breakStart = timings.breakStart ? parseTimeToMinutes(timings.breakStart) : null;
  const breakEnd = timings.breakEnd ? parseTimeToMinutes(timings.breakEnd) : null;

  const slots: string[] = [];
  for (let current = startMins; current + duration <= endMins; current += duration) {
    if (
      breakStart !== null &&
      breakEnd !== null &&
      current >= breakStart &&
      current < breakEnd
    ) {
      continue;
    }
    slots.push(minutesToTimeString(current));
  }
  return slots;
}

export function isSlotInPast(dateStr: string, slotTime: string, now = new Date()): boolean {
  const todayStr = getLocalTodayString(now);
  if (dateStr < todayStr) return true;
  if (dateStr > todayStr) return false;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const slotMinutes = parseTimeToMinutes(slotTime);
  return slotMinutes <= currentMinutes;
}
