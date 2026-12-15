// @ts-check
// Calendar-day arithmetic on ISO dates (YYYY-MM-DD), in UTC so time zones and
// daylight saving never shift a day. Nothing here reads the clock.

const DAY_MS = 86_400_000;

/** @param {string} iso */
const toDayNumber = (iso) => {
  const [year, month, day] = iso.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / DAY_MS;
};

/** @param {number} dayNumber */
const fromDayNumber = (dayNumber) => new Date(dayNumber * DAY_MS).toISOString().slice(0, 10);

/**
 * @param {string} iso
 * @param {number} days may be negative
 */
export function addDays(iso, days) {
  return fromDayNumber(toDayNumber(iso) + days);
}

/**
 * Whole calendar days from `todayIso` to `dateIso` (negative once passed).
 * @param {string} dateIso
 * @param {string} todayIso
 */
export function daysUntil(dateIso, todayIso) {
  return toDayNumber(dateIso) - toDayNumber(todayIso);
}

/**
 * @param {string} iso
 * @returns {number} 0 = Sunday … 6 = Saturday
 */
export function dayOfWeek(iso) {
  return new Date(toDayNumber(iso) * DAY_MS).getUTCDay();
}
