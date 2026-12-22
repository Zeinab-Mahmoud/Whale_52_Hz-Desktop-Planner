import { dateToKey, keyToDate, addDays, addWeeks } from './dateUtils';

const RECURRENCE_TYPES = ['none', 'daily', 'weekly', 'monthly'];

const RECURRENCE_LABELS = {
  none: 'None',
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
};

function isRecurring(task) {
  return task.recurrence && task.recurrence.type && task.recurrence.type !== 'none';
}

function getRecurrenceType(task) {
  if (!task.recurrence) return 'none';
  return task.recurrence.type || 'none';
}

function isOccurrenceCompleted(task, dateKey) {
  if (!task.completedDates) return false;
  return !!task.completedDates[dateKey];
}

function setOccurrenceCompleted(task, dateKey, completed) {
  const completedDates = { ...(task.completedDates || {}) };
  if (completed) {
    completedDates[dateKey] = Date.now();
  } else {
    delete completedDates[dateKey];
  }
  return completedDates;
}

function doesTaskOccurOnDate(task, dateKey) {
  const type = getRecurrenceType(task);
  if (type === 'none') return task.date === dateKey;
  if (dateKey < task.date) return false;
  if (task.recurrence.endDate && dateKey > task.recurrence.endDate) return false;
  if (task.date === dateKey) return true;

  const taskDate = keyToDate(task.date);
  const checkDate = keyToDate(dateKey);

  switch (type) {
    case 'daily': {
      const diffDays = Math.round((checkDate - taskDate) / (1000 * 60 * 60 * 24));
      return diffDays > 0 && diffDays % 1 === 0;
    }
    case 'weekly': {
      if (taskDate.getDay() !== checkDate.getDay()) return false;
      const diffDays = Math.round((checkDate - taskDate) / (1000 * 60 * 60 * 24));
      return diffDays > 0 && diffDays % 7 === 0;
    }
    case 'monthly': {
      if (taskDate.getDate() !== checkDate.getDate()) return false;
      const diffMonths = (checkDate.getFullYear() - taskDate.getFullYear()) * 12 +
        (checkDate.getMonth() - taskDate.getMonth());
      return diffMonths > 0;
    }
    default:
      return false;
  }
}

function getNextOccurrenceDate(task, fromDate) {
  const type = getRecurrenceType(task);
  if (type === 'none') return null;

  const baseDate = keyToDate(task.date);
  const from = fromDate ? keyToDate(fromDate) : new Date();

  switch (type) {
    case 'daily': {
      const next = new Date(from);
      next.setDate(next.getDate() + 1);
      return dateToKey(next);
    }
    case 'weekly': {
      const next = new Date(from);
      next.setDate(next.getDate() + 7);
      return dateToKey(next);
    }
    case 'monthly': {
      const next = new Date(from);
      next.setMonth(next.getMonth() + 1);
      return dateToKey(next);
    }
    default:
      return null;
  }
}

function createVirtualTask(task, occurrenceDateKey) {
  if (!isRecurring(task) || task.date === occurrenceDateKey) return task;
  return {
    ...task,
    id: `${task.id}_${occurrenceDateKey}`,
    baseTaskId: task.id,
    date: occurrenceDateKey,
    completed: isOccurrenceCompleted(task, occurrenceDateKey),
    isVirtualOccurrence: true,
  };
}

function getOccurrencesForDate(allTasks, dateKey) {
  const results = [];
  for (const task of allTasks) {
    if (!isRecurring(task)) continue;
    if (doesTaskOccurOnDate(task, dateKey)) {
      results.push(createVirtualTask(task, dateKey));
    }
  }
  return results;
}

function getUpcomingOccurrences(allTasks, fromDateKey) {
  const results = [];
  const todayKey = dateToKey(new Date());
  const maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + 90);
  const maxDateKey = dateToKey(maxDate);

  for (const task of allTasks) {
    if (!isRecurring(task)) continue;
    if (task.completed) continue;

    const checkDate = new Date(keyToDate(fromDateKey));
    checkDate.setDate(checkDate.getDate() + 1);

    while (true) {
      const checkKey = dateToKey(checkDate);
      if (checkKey > maxDateKey) break;
      if (task.recurrence.endDate && checkKey > task.recurrence.endDate) break;

      if (doesTaskOccurOnDate(task, checkKey) && !isOccurrenceCompleted(task, checkKey)) {
        results.push(createVirtualTask(task, checkKey));
      }
      checkDate.setDate(checkDate.getDate() + 1);
    }
  }

  return results.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (!a.time && !b.time) return 0;
    if (!a.time) return 1;
    if (!b.time) return -1;
    return a.time.localeCompare(b.time);
  });
}

function getRecurringTasksForDate(allTasks, dateKey) {
  const results = [];
  for (const task of allTasks) {
    if (!isRecurring(task)) continue;
    if (!doesTaskOccurOnDate(task, dateKey)) continue;
    if (task.date === dateKey) {
      results.push({
        ...task,
        completed: isOccurrenceCompleted(task, dateKey),
      });
    } else {
      results.push(createVirtualTask(task, dateKey));
    }
  }
  return results;
}

export {
  RECURRENCE_TYPES,
  RECURRENCE_LABELS,
  isRecurring,
  getRecurrenceType,
  isOccurrenceCompleted,
  setOccurrenceCompleted,
  doesTaskOccurOnDate,
  getNextOccurrenceDate,
  createVirtualTask,
  getOccurrencesForDate,
  getUpcomingOccurrences,
  getRecurringTasksForDate,
};
