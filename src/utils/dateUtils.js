const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getTodayKey() {
  const now = new Date();
  return dateToKey(now);
}

function dateToKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function keyToDate(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function isToday(dateKey) {
  return dateKey === getTodayKey();
}

function isSameDay(key1, key2) {
  return key1 === key2;
}

function formatTime(date) {
  let hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12;
  return `${hours}:${minutes} ${ampm}`;
}

function formatDate(date) {
  const month = MONTHS[date.getMonth()];
  const day = date.getDate();
  const year = date.getFullYear();
  return `${month} ${day}, ${year}`;
}

function formatDateLong(date) {
  const dayName = DAYS[date.getDay()];
  const month = MONTHS[date.getMonth()];
  const day = date.getDate();
  const year = date.getFullYear();
  return `${dayName}, ${month} ${day}, ${year}`;
}

function getDayName(date) {
  return DAYS[date.getDay()];
}

function getShortDayName(date) {
  return DAYS[date.getDay()].slice(0, 3);
}

function addDays(date, n) {
  const result = new Date(date);
  result.setDate(result.getDate() + n);
  return result;
}

function addWeeks(date, n) {
  return addDays(date, n * 7);
}

function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getWeekDays(weekStart) {
  const days = [];
  for (let i = 0; i < 7; i++) {
    days.push(addDays(weekStart, i));
  }
  return days;
}

function getWeekKey(weekStart) {
  return dateToKey(weekStart);
}

function formatMonthDay(date) {
  const month = MONTHS[date.getMonth()];
  const day = date.getDate();
  return `${month} ${day}`;
}

function isTomorrow(dateKey) {
  const tomorrow = addDays(new Date(), 1);
  return dateKey === dateToKey(tomorrow);
}

function formatUpcomingDate(dateKey) {
  if (isTomorrow(dateKey)) return 'TOMORROW';
  const date = keyToDate(dateKey);
  const dayName = DAYS[date.getDay()];
  const month = MONTHS[date.getMonth()];
  const day = date.getDate();
  return `${dayName}, ${month} ${day}`;
}

export {
  DAYS,
  MONTHS,
  getTodayKey,
  dateToKey,
  keyToDate,
  isToday,
  isTomorrow,
  isSameDay,
  formatTime,
  formatDate,
  formatDateLong,
  formatUpcomingDate,
  getDayName,
  getShortDayName,
  addDays,
  addWeeks,
  getWeekStart,
  getWeekDays,
  getWeekKey,
  formatMonthDay,
};
