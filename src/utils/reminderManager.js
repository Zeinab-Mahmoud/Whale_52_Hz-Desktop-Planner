import { getTodayKey } from './dateUtils';

/**
 * Check if a task is overdue
 */
export function isTaskOverdue(task) {
  if (task.completed) return false;
  if (!task.time) return false;
  if (task.date !== getTodayKey()) return false;

  const now = new Date();
  const [hourStr, minuteStr] = task.time.split(':');
  const taskHour = parseInt(hourStr, 10);
  const taskMinute = parseInt(minuteStr, 10);

  const taskTimeMinutes = taskHour * 60 + taskMinute;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  return nowMinutes > taskTimeMinutes;
}

/**
 * Check if a task is overdue, considering recurring task completion
 */
export function isTaskOverdueWithRecurrence(task) {
  if (task.completed) return false;
  if (task.completedDates && task.completedDates[getTodayKey()]) return false;
  return isTaskOverdue(task);
}

/**
 * Sort tasks by time (24h format string)
 */
export function sortByTime(tasks) {
  return [...tasks].sort((a, b) => {
    if (!a.time && !b.time) return 0;
    if (!a.time) return 1;
    if (!b.time) return -1;
    return a.time.localeCompare(b.time);
  });
}

/**
 * Sort tasks by status (incomplete first, completed last)
 */
export function sortByStatus(tasks) {
  return [...tasks].sort((a, b) => {
    if (a.completed === b.completed) return 0;
    return a.completed ? 1 : -1;
  });
}

/**
 * Get upcoming tasks: incomplete tasks on dates AFTER today.
 * Today's tasks belong only to Today View.
 */
export function getUpcomingTasks(allTasks) {
  const todayKey = getTodayKey();

  return allTasks
    .filter((t) => {
      if (t.completed) return false;
      if (t.date <= todayKey) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      if (!a.time && !b.time) return 0;
      if (!a.time) return 1;
      if (!b.time) return -1;
      return a.time.localeCompare(b.time);
    });
}

/**
 * Get overdue tasks from today
 */
export function getOverdueTasks(allTasks) {
  return allTasks.filter((t) => isTaskOverdue(t));
}
