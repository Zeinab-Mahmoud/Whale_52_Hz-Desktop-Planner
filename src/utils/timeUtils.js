/**
 * Time utility functions for 52Hz Desktop Planner
 * Handles AM/PM conversion and time formatting
 */

/**
 * Parse a time string (HH:MM 24h format) to { hour, minute, period }
 */
export function parseTime(timeStr) {
  if (!timeStr) return { hour: 12, minute: 0, period: 'AM' };

  const [hourStr, minuteStr] = timeStr.split(':');
  let hour = parseInt(hourStr, 10);
  const minute = parseInt(minuteStr, 10);

  let period = 'AM';
  if (hour >= 12) {
    period = 'PM';
    if (hour > 12) hour -= 12;
  } else if (hour === 0) {
    hour = 12;
  }

  return { hour, minute, period };
}

/**
 * Convert { hour, minute, period } to HH:MM 24h format string
 */
export function toTime24(hour, minute, period) {
  let h = hour;
  if (period === 'PM' && hour !== 12) h += 12;
  if (period === 'AM' && hour === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/** Arabic 12-hour labels for the two periods. */
export const PERIOD_LABELS = { AM: 'ص', PM: 'م' };

/**
 * Format time string for display: "02:30 م"
 */
export function formatTimeDisplay(timeStr) {
  if (!timeStr) return '';
  const { hour, minute, period } = parseTime(timeStr);
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${PERIOD_LABELS[period]}`;
}
