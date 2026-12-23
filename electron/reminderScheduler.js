const { showAlarm } = require('./alarmManager');

const MAX_DELAY_MS = 2147483647; // setTimeout limit (~24.8 days)

let timers = [];

function parseFireAt(dateKey, timeStr) {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateKey || ''));
  const tm = /^(\d{1,2}):(\d{2})$/.exec(String(timeStr || ''));
  if (!dm || !tm) return null;
  const at = new Date(+dm[1], +dm[2] - 1, +dm[3], +tm[1], +tm[2], 0, 0).getTime();
  return Number.isNaN(at) ? null : at;
}

function clearReminders() {
  for (const t of timers) clearTimeout(t.handle);
  timers = [];
}

function syncReminders(tasks) {
  clearReminders();
  if (!Array.isArray(tasks)) return;

  const now = Date.now();
  for (const task of tasks) {
    if (!task || task.completed || !task.date || !task.time) continue;

    const fireAt = parseFireAt(task.date, task.time);
    if (fireAt === null || fireAt <= now) continue; // skip times already past

    const delay = fireAt - now;
    if (delay > MAX_DELAY_MS) continue; // too far out; picked up by a later sync

    const handle = setTimeout(() => {
      timers = timers.filter((t) => t.handle !== handle);
      showAlarm(task);
    }, delay);
    timers.push({ id: task.id, handle });
  }
}

module.exports = { syncReminders, clearReminders };
