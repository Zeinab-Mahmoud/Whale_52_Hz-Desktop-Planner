import { useState, useEffect, useCallback, useRef } from 'react';
import {
  loadTasks, saveTasks, loadSections, saveSections, migrateData,
} from '../utils/taskStorage';
import { getTodayKey, getWeekStart, getWeekDays, dateToKey } from '../utils/dateUtils';
import {
  isTaskOverdue, getUpcomingTasks, getOverdueTasks, sortByTime, sortByStatus,
} from '../utils/reminderManager';
import {
  isRecurring, doesTaskOccurOnDate, isOccurrenceCompleted,
  setOccurrenceCompleted, getRecurringTasksForDate, getUpcomingOccurrences,
} from '../utils/recurrenceUtils';
import { sanitizeTags } from '../utils/tagUtils';

const DEFAULT_TASKS = [
  { title: 'React Practice', time: '' },
  { title: 'JavaScript', time: '' },
  { title: 'Teacher Dashboard', time: '' },
  { title: 'English Practice', time: '' },
  { title: 'Problem Solving', time: '' },
];

let nextId = Date.now();
let nextSectionId = Date.now() + 100000;

function createTask(title, time, dateKey, sectionId, priority, recurrence, tags) {
  return {
    id: nextId++,
    title,
    completed: false,
    date: dateKey || getTodayKey(),
    time: time || '',
    sectionId: sectionId || null,
    priority: priority || 'none',
    recurrence: recurrence || { type: 'none' },
    completedDates: {},
    tags: sanitizeTags(tags),
    subtasks: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    order: Date.now(),
  };
}

function createSection(title, dateKey, order, isDefault = false) {
  return {
    id: nextSectionId++,
    title,
    date: dateKey,
    order: order || 0,
    isDefault,
  };
}

function useTasks() {
  const [allTasks, setAllTasks] = useState(() => {
    const savedTasks = loadTasks();
    const savedSections = loadSections();
    const { tasks, sections } = migrateData(savedTasks, savedSections);

    if (tasks.length > 0) {
      nextId = Math.max(...tasks.map((t) => t.id), Date.now()) + 1;
      nextSectionId = Math.max(...sections.map((s) => s.id), Date.now()) + 100001;
      setTimeout(() => setAllSections(sections), 0);
      return tasks;
    }

    const today = getTodayKey();
    const defaultSection = createSection('General', today, 0, true);
    nextSectionId = defaultSection.id + 1;
    setTimeout(() => setAllSections([defaultSection]), 0);

    return DEFAULT_TASKS.map((t) =>
      createTask(t.title, t.time, today, defaultSection.id)
    );
  });

  const [allSections, setAllSections] = useState(() => {
    const savedTasks = loadTasks();
    const savedSections = loadSections();
    const { sections } = migrateData(savedTasks, savedSections);
    return sections;
  });

  const [todayKey, setTodayKey] = useState(getTodayKey());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [weekStart, setWeekStart] = useState(() => getWeekStart(new Date()));
  const [selectedSectionId, setSelectedSectionId] = useState(null);
  const [overdueTick, setOverdueTick] = useState(0);
  const intervalRef = useRef(null);

  const tasksSaveTimer = useRef(null);
  const sectionsSaveTimer = useRef(null);

  useEffect(() => {
    if (tasksSaveTimer.current) clearTimeout(tasksSaveTimer.current);
    tasksSaveTimer.current = setTimeout(() => {
      saveTasks(allTasks);
    }, 300);
    return () => {
      if (tasksSaveTimer.current) clearTimeout(tasksSaveTimer.current);
    };
  }, [allTasks]);

  useEffect(() => {
    if (sectionsSaveTimer.current) clearTimeout(sectionsSaveTimer.current);
    sectionsSaveTimer.current = setTimeout(() => {
      saveSections(allSections);
    }, 300);
    return () => {
      if (sectionsSaveTimer.current) clearTimeout(sectionsSaveTimer.current);
    };
  }, [allSections]);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      const now = getTodayKey();
      if (now !== todayKey) {
        setTodayKey(now);
      }
    }, 10000);
    return () => clearInterval(intervalRef.current);
  }, [todayKey]);

  useEffect(() => {
    const timer = setInterval(() => {
      setOverdueTick((t) => t + 1);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const selectedDateKey = dateToKey(selectedDate);

  const todayTasks = (() => {
    const direct = allTasks.filter((t) => t.date === todayKey);
    const recurring = getRecurringTasksForDate(allTasks, todayKey)
      .filter((t) => t.date !== todayKey);
    return [...direct, ...recurring].sort((a, b) => a.order - b.order);
  })();

  const selectedDayTasks = (() => {
    const direct = allTasks.filter((t) => t.date === selectedDateKey);
    const recurring = getRecurringTasksForDate(allTasks, selectedDateKey)
      .filter((t) => t.date !== selectedDateKey);
    return [...direct, ...recurring].sort((a, b) => a.order - b.order);
  })();

  const selectedDaySections = (() => {
    const existing = allSections
      .filter((s) => s.date === selectedDateKey)
      .sort((a, b) => a.order - b.order);

    const recurringTasks = getRecurringTasksForDate(allTasks, selectedDateKey)
      .filter((t) => t.date !== selectedDateKey);

    if (recurringTasks.length === 0) return existing;

    const existingSectionIds = new Set(existing.map((s) => s.id));
    const virtualSections = [];
    const seenSectionIds = new Set();

    for (const task of recurringTasks) {
      if (task.sectionId && !existingSectionIds.has(task.sectionId) && !seenSectionIds.has(task.sectionId)) {
        seenSectionIds.add(task.sectionId);
        const original = allSections.find((s) => s.id === task.sectionId);
        virtualSections.push({
          id: task.sectionId,
          title: original ? original.title : 'General',
          date: selectedDateKey,
          order: existing.length + virtualSections.length,
          isDefault: false,
          isVirtual: true,
        });
      }
    }

    return [...existing, ...virtualSections].sort((a, b) => a.order - b.order);
  })();

  const upcomingTasks = (() => {
    const direct = getUpcomingTasks(allTasks);
    const recurring = getUpcomingOccurrences(allTasks, todayKey);
    const all = [...direct, ...recurring];
    const seen = new Set();
    return all.filter((t) => {
      const key = t.isVirtualOccurrence ? `${t.baseTaskId}_${t.date}` : t.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      if (!a.time && !b.time) return 0;
      if (!a.time) return 1;
      if (!b.time) return -1;
      return a.time.localeCompare(b.time);
    });
  })();

  const overdueTasks = (() => {
    const direct = getOverdueTasks(allTasks);
    const todayRecurring = getRecurringTasksForDate(allTasks, todayKey)
      .filter((t) => t.date !== todayKey && !t.completed && t.time);
    return [...direct, ...todayRecurring];
  })();

  const getTasksForDate = useCallback(
    (dateKey) => {
      const direct = allTasks.filter((t) => t.date === dateKey);
      const recurring = getRecurringTasksForDate(allTasks, dateKey)
        .filter((t) => t.date !== dateKey);
      return [...direct, ...recurring].sort((a, b) => a.order - b.order);
    },
    [allTasks]
  );

  const getTasksForSection = useCallback(
    (sectionId) => {
      return allTasks
        .filter((t) => t.sectionId === sectionId)
        .sort((a, b) => a.order - b.order);
    },
    [allTasks]
  );

  const getSectionsForDate = useCallback(
    (dateKey) => {
      const existing = allSections
        .filter((s) => s.date === dateKey)
        .sort((a, b) => a.order - b.order);

      const recurringTasks = getRecurringTasksForDate(allTasks, dateKey)
        .filter((t) => t.date !== dateKey);

      if (recurringTasks.length === 0) return existing;

      const existingSectionIds = new Set(existing.map((s) => s.id));
      const virtualSections = [];
      const seenSectionIds = new Set();

      for (const task of recurringTasks) {
        if (task.sectionId && !existingSectionIds.has(task.sectionId) && !seenSectionIds.has(task.sectionId)) {
          seenSectionIds.add(task.sectionId);
          const original = allSections.find((s) => s.id === task.sectionId);
          virtualSections.push({
            id: task.sectionId,
            title: original ? original.title : 'General',
            date: dateKey,
            order: existing.length + virtualSections.length,
            isDefault: false,
            isVirtual: true,
          });
        }
      }

      return [...existing, ...virtualSections].sort((a, b) => a.order - b.order);
    },
    [allSections, allTasks]
  );

  const addTask = useCallback((title, time, dateKey, sectionId, priority, recurrence, tags) => {
    const task = createTask(
      title, time, dateKey || getTodayKey(), sectionId || null, priority, recurrence, tags
    );
    setAllTasks((prev) => [...prev, task]);
  }, []);

  const toggleTask = useCallback((id) => {
    if (typeof id === 'string' && id.includes('_')) {
      const parts = id.split('_');
      const baseId = parseInt(parts[0], 10);
      const dateKey = parts.slice(1).join('_');
      setAllTasks((prev) =>
        prev.map((t) => {
          if (t.id !== baseId) return t;
          const completedDates = { ...(t.completedDates || {}) };
          if (completedDates[dateKey]) {
            delete completedDates[dateKey];
          } else {
            completedDates[dateKey] = Date.now();
          }
          return { ...t, completedDates, updatedAt: Date.now() };
        })
      );
    } else {
      setAllTasks((prev) =>
        prev.map((t) =>
          t.id === id ? { ...t, completed: !t.completed, updatedAt: Date.now() } : t
        )
      );
    }
  }, []);

  const deleteTask = useCallback((id) => {
    if (typeof id === 'string' && id.includes('_')) {
      const parts = id.split('_');
      const baseId = parseInt(parts[0], 10);
      const dateKey = parts.slice(1).join('_');
      setAllTasks((prev) =>
        prev.map((t) => {
          if (t.id !== baseId) return t;
          const completedDates = { ...(t.completedDates || {}) };
          delete completedDates[dateKey];
          return { ...t, completedDates, updatedAt: Date.now() };
        })
      );
    } else {
      setAllTasks((prev) => prev.filter((t) => t.id !== id));
    }
  }, []);

  const editTask = useCallback((id, updates) => {
    if (typeof id === 'string' && id.includes('_')) {
      const parts = id.split('_');
      const baseId = parseInt(parts[0], 10);
      setAllTasks((prev) =>
        prev.map((t) =>
          t.id === baseId ? { ...t, ...updates, updatedAt: Date.now() } : t
        )
      );
    } else {
      setAllTasks((prev) =>
        prev.map((t) =>
          t.id === id ? { ...t, ...updates, updatedAt: Date.now() } : t
        )
      );
    }
  }, []);

  const moveTask = useCallback((id, direction, sectionId) => {
    const realId = typeof id === 'string' && id.includes('_')
      ? parseInt(id.split('_')[0], 10) : id;
    setAllTasks((prev) => {
      const sectionTasks = prev
        .filter((t) => t.sectionId === sectionId)
        .sort((a, b) => a.order - b.order);
      const otherTasks = prev.filter((t) => t.sectionId !== sectionId);

      const idx = sectionTasks.findIndex((t) => t.id === realId);
      if (idx === -1) return prev;

      const newIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (newIdx < 0 || newIdx >= sectionTasks.length) return prev;

      const swapped = [...sectionTasks];
      const tempOrder = swapped[idx].order;
      swapped[idx] = { ...swapped[idx], order: swapped[newIdx].order };
      swapped[newIdx] = { ...swapped[newIdx], order: tempOrder };

      return [...otherTasks, ...swapped];
    });
  }, []);

  const addSection = useCallback(
    (title, dateKey, isDefault = false) => {
      const date = dateKey || selectedDateKey;
      const existingCount = allSections.filter((s) => s.date === date).length;
      const section = createSection(title, date, existingCount, isDefault);
      setAllSections((prev) => [...prev, section]);
      return section.id;
    },
    [allSections, selectedDateKey]
  );

  const editSection = useCallback((id, newTitle) => {
    setAllSections((prev) =>
      prev.map((s) => (s.id === id ? { ...s, title: newTitle } : s))
    );
  }, []);

  const deleteSection = useCallback((id) => {
    setAllSections((prevSections) => {
      const sectionToDelete = prevSections.find((s) => s.id === id);
      if (!sectionToDelete) return prevSections;
      if (sectionToDelete.isDefault) return prevSections;

      const generalSection =
        prevSections.find(
          (s) => s.isDefault && s.date === sectionToDelete.date && s.id !== id
        ) ||
        prevSections.find(
          (s) => s.title === 'General' && s.date === sectionToDelete.date && s.id !== id
        );

      const newSections = prevSections.filter((s) => s.id !== id);

      if (generalSection) {
        setAllTasks((prevTasks) =>
          prevTasks.map((t) =>
            t.sectionId === id ? { ...t, sectionId: generalSection.id } : t
          )
        );
      } else {
        setAllTasks((prevTasks) => prevTasks.filter((t) => t.sectionId !== id));
      }

      return newSections;
    });
  }, []);

  const completedCount = todayTasks.filter((t) => t.completed).length;
  const totalCount = todayTasks.length;

  const selectedCompletedCount = selectedDayTasks.filter((t) => t.completed).length;
  const selectedTotalCount = selectedDayTasks.length;

  const weekDays = getWeekDays(weekStart);
  const weekStats = weekDays.map((day) => {
    const key = dateToKey(day);
    const dayTasks = getTasksForDate(key);
    return {
      date: day,
      dateKey: key,
      total: dayTasks.length,
      completed: dayTasks.filter((t) => t.completed).length,
    };
  });

  const weekCompletedTotal = weekStats.reduce((sum, d) => sum + d.completed, 0);
  const weekTaskTotal = weekStats.reduce((sum, d) => sum + d.total, 0);
  const weekOverdueTotal = weekStats.reduce((sum, d) => sum + d.overdue, 0);
  const weekRemainingTotal = Math.max(0, weekTaskTotal - weekCompletedTotal - weekOverdueTotal);

  const weekStatsWithOverdue = weekStats.map((day) => ({
    ...day,
    overdue: getTasksForDate(day.dateKey).filter(
      (t) => isTaskOverdue(t)
    ).length,
    hasTimedTasks: getTasksForDate(day.dateKey).some(
      (t) => t.time
    ),
  }));

  const goToPreviousWeek = () => {
    const prev = new Date(weekStart);
    prev.setDate(prev.getDate() - 7);
    setWeekStart(prev);
  };

  const goToNextWeek = () => {
    const next = new Date(weekStart);
    next.setDate(next.getDate() + 7);
    setWeekStart(next);
  };

  const goToCurrentWeek = () => {
    const now = new Date();
    setWeekStart(getWeekStart(now));
    selectDate(now);
  };

  const selectDate = (date) => {
    setSelectedDate(date);
    setSelectedSectionId(null);
  };

  const isCurrentWeek = dateToKey(weekStart) === dateToKey(getWeekStart(new Date()));

  return {
    allTasks, allSections, todayTasks, selectedDayTasks, selectedDaySections,
    upcomingTasks, overdueTasks, completedCount, totalCount,
    selectedCompletedCount, selectedTotalCount, selectedDate, selectedDateKey,
    selectedSectionId, setSelectedSectionId, weekStart, weekDays,
    weekStats: weekStatsWithOverdue, weekCompletedTotal, weekTaskTotal,
    weekOverdueTotal, weekRemainingTotal,
    isCurrentWeek, addTask, toggleTask, deleteTask, editTask, moveTask,
    getTasksForDate, getTasksForSection, getSectionsForDate,
    addSection, editSection, deleteSection,
    goToPreviousWeek, goToNextWeek, goToCurrentWeek, selectDate,
  };
}

export default useTasks;
