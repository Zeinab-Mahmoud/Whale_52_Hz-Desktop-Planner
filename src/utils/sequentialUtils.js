import { getRecurringTasksForDate } from './recurrenceUtils';

/**
 * Sequential ("متسلسل") day lock.
 *
 * A section is the same series across days when it carries the same name, so a
 * chain is "every block with this name, by date". When a block is sequential,
 * its day stays locked until every task of the previous day of the same series
 * is done: locked blocks cannot be completed or reordered.
 */

function normalizeSectionTitle(title) {
  return String(title || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

function taskKey(task) {
  if (!task) return '';
  return task.isVirtualOccurrence ? `${task.baseTaskId}_${task.date}` : String(task.id);
}

function buildSectionLocks(allSections, allTasks) {
  const sections = Array.isArray(allSections) ? allSections : [];
  const tasks = Array.isArray(allTasks) ? allTasks : [];

  const sectionById = new Map(sections.map((s) => [s.id, s]));
  const titleOfSection = (sectionId) => {
    const section = sectionById.get(sectionId);
    return section ? normalizeSectionTitle(section.title) : '';
  };

  const tasksCache = new Map();
  const tasksForDate = (dateKey) => {
    if (tasksCache.has(dateKey)) return tasksCache.get(dateKey);
    const direct = tasks.filter((t) => t.date === dateKey);
    const recurring = getRecurringTasksForDate(tasks, dateKey).filter((t) => t.date !== dateKey);
    const list = [...direct, ...recurring];
    tasksCache.set(dateKey, list);
    return list;
  };

  const remainingCache = new Map();
  const remainingFor = (dateKey, key) => {
    const cacheKey = `${dateKey}|${key}`;
    if (remainingCache.has(cacheKey)) return remainingCache.get(cacheKey);
    const remaining = tasksForDate(dateKey).filter(
      (t) => !t.completed && titleOfSection(t.sectionId) === key
    ).length;
    remainingCache.set(cacheKey, remaining);
    return remaining;
  };

  // key -> date -> [sections]
  const chains = new Map();
  sections.forEach((section) => {
    const key = normalizeSectionTitle(section.title);
    if (!key) return;
    if (!chains.has(key)) chains.set(key, new Map());
    const byDate = chains.get(key);
    if (!byDate.has(section.date)) byDate.set(section.date, []);
    byDate.get(section.date).push(section);
  });

  const sectionLocks = {};
  const taskLocks = new Set();
  const dateLocks = {};

  chains.forEach((byDate, key) => {
    const dates = [...byDate.keys()].sort();
    dates.forEach((date, index) => {
      const group = byDate.get(date);
      const sequential = group.some((s) => Boolean(s.sequential));
      const earlierDate = index > 0 ? dates[index - 1] : null;
      const remaining = sequential && earlierDate ? remainingFor(earlierDate, key) : 0;
      const locked = remaining > 0;

      group.forEach((section) => {
        sectionLocks[section.id] = { locked, remaining, earlierDate, sequential };
      });

      if (!locked) return;

      if (!dateLocks[date]) dateLocks[date] = [];
      dateLocks[date].push({ title: group[0].title, remaining, earlierDate });
      tasksForDate(date).forEach((task) => {
        if (titleOfSection(task.sectionId) === key) taskLocks.add(taskKey(task));
      });
    });
  });

  return { sectionLocks, taskLocks, dateLocks };
}

export { normalizeSectionTitle, taskKey, buildSectionLocks };
