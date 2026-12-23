import { getTodayKey, dateToKey, keyToDate } from './dateUtils';

/** How much sleep the bedtime line aims for (7 hours). */
const SLEEP_NEED_MINUTES = 7 * 60;

const DEFAULT_WAKE_TIME = '07:00';
const DEFAULT_TASK_MINUTES = 30;

function parseClock(value) {
  const [h, m] = String(value || '').split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(h)) return 7 * 60;
  return (h % 24) * 60 + (Number.isNaN(m) ? 0 : Math.min(59, Math.max(0, m)));
}

function minutesToClock(minutes) {
  const m = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** «7 ص» / «7:30 ص» */
function formatHourShort(timeStr) {
  const total = parseClock(timeStr);
  const h24 = Math.floor(total / 60);
  const m = total % 60;
  const period = h24 >= 12 ? 'م' : 'ص';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return m === 0 ? `${h12} ${period}` : `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

/** «2:00 ص» / «12:15 ص» — clock time without a leading zero. */
function formatClockLabel(minutes) {
  const total = ((minutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(total / 60);
  const m = total % 60;
  const period = h24 >= 12 ? 'م' : 'ص';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

/** «6 ساعات و45 د» / «ساعتين ونص» / «45 د» */
function formatDuration(minutes) {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  let base;
  if (h === 0) return `${m} د`;
  if (h === 1) base = 'ساعة';
  else if (h === 2) base = 'ساعتين';
  else if (h <= 10) base = `${h} ساعات`;
  else base = `${h} ساعة`;
  if (m === 0) return base;
  if (m === 30) return `${base} ونص`;
  if (m === 15) return `${base} وربع`;
  return `${base} و${m} د`;
}

/** Hours as a short number: 3.5, 5, 0. */
function formatHoursShort(minutes) {
  const hours = Math.max(0, minutes) / 60;
  const rounded = Math.round(hours * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function daysUntilLabel(dateKey, todayKey) {
  const days = Math.round((keyToDate(dateKey) - keyToDate(todayKey)) / (1000 * 60 * 60 * 24));
  if (days <= 0) return 'النهاردة';
  if (days === 1) return 'بكرة';
  if (days <= 10) return `${days} أيام`;
  return `${days} يوم`;
}

function nearestDeadline(allTasks, todayKey) {
  const candidates = (Array.isArray(allTasks) ? allTasks : [])
    .filter((t) => !t.completed && t.date && t.date >= todayKey)
    .sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      if (!a.time && !b.time) return 0;
      if (!a.time) return 1;
      if (!b.time) return -1;
      return a.time.localeCompare(b.time);
    });
  if (candidates.length === 0) return null;
  const task = candidates[0];
  return { title: task.title, daysLabel: daysUntilLabel(task.date, todayKey) };
}

/**
 * The three lines under today's list: sleep now, last bedtime, nearest deadline,
 * plus the time-shortage warning when the remaining work doesn't fit before bed.
 */
function buildDayInsights({
  now = new Date(),
  wakeUpTime = DEFAULT_WAKE_TIME,
  taskMinutes = DEFAULT_TASK_MINUTES,
  todayTasks = [],
  allTasks = [],
} = {}) {
  const todayKey = getTodayKey();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  let wakeMinutes = parseClock(wakeUpTime);
  if (wakeMinutes <= nowMinutes) wakeMinutes += 1440;

  const sleepNowMinutes = wakeMinutes - nowMinutes;
  const bedtimeMinutes = wakeMinutes - SLEEP_NEED_MINUTES;
  const availableMinutes = Math.max(0, bedtimeMinutes - nowMinutes);

  const remaining = todayTasks.filter((t) => !t.completed).length;
  const perTask = Math.max(1, parseInt(taskMinutes, 10) || DEFAULT_TASK_MINUTES);
  const neededMinutes = remaining * perTask;

  const warning = remaining > 0 && neededMinutes > availableMinutes
    ? {
        neededLabel: formatDuration(neededMinutes),
        availableLabel: formatHoursShort(availableMinutes),
      }
    : null;

  return {
    sleepNowLabel: formatDuration(sleepNowMinutes),
    wakeLabel: formatHourShort(wakeUpTime),
    bedtimeLabel: formatClockLabel(bedtimeMinutes),
    deadline: nearestDeadline(allTasks, todayKey),
    warning,
    remaining,
    todayKey,
    currentDateKey: dateToKey(now),
  };
}

export {
  SLEEP_NEED_MINUTES,
  DEFAULT_WAKE_TIME,
  DEFAULT_TASK_MINUTES,
  parseClock,
  minutesToClock,
  formatClockLabel,
  formatHourShort,
  formatDuration,
  formatHoursShort,
  daysUntilLabel,
  buildDayInsights,
};
