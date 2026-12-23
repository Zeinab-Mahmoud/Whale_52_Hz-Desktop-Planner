const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const AR_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];
const AR_SHORT_DAYS = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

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

function isTomorrow(dateKey) {
  const tomorrow = addDays(new Date(), 1);
  return dateKey === dateToKey(tomorrow);
}

function getShortDayName(date) {
  return AR_SHORT_DAYS[date.getDay()];
}

function formatDateLong(date) {
  return `${AR_DAYS[date.getDay()]} ${date.getDate()} ${AR_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

function formatUpcomingDate(dateKey) {
  if (isTomorrow(dateKey)) return 'بكرة';
  return formatArabicDate(keyToDate(dateKey));
}

function formatArabicDate(date) {
  return `${AR_DAYS[date.getDay()]} ${date.getDate()} ${AR_MONTHS[date.getMonth()]}`;
}

/** "النهاردة" / "امبارح" / "الثلاثاء 22 ديسمبر" for a date key. */
function formatArabicDayLabel(dateKey) {
  const today = getTodayKey();
  if (dateKey === today) return 'النهاردة';
  if (dateKey === dateToKey(addDays(new Date(), -1))) return 'امبارح';
  return formatArabicDate(keyToDate(dateKey));
}

export {
  AR_DAYS,
  AR_MONTHS,
  AR_SHORT_DAYS,
  formatArabicDate,
  formatArabicDayLabel,
  getTodayKey,
  dateToKey,
  keyToDate,
  isToday,
  isTomorrow,
  isSameDay,
  formatDateLong,
  formatUpcomingDate,
  getShortDayName,
  addDays,
  addWeeks,
  getWeekStart,
  getWeekDays,
};
