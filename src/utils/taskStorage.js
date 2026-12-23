import { sanitizeTags } from './tagUtils';
import { normalizeSubtasks } from './subtaskUtils';

const TASKS_KEY = '52hz-tasks';
const SECTIONS_KEY = '52hz-sections';
const SCHEMA_VERSION_KEY = '52hz-schema-version';
const CURRENT_SCHEMA_VERSION = 7;

function loadTasks() {
  try {
    const raw = localStorage.getItem(TASKS_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    return parsed;
  } catch (e) {
    console.error('[TaskStorage] loadTasks: parse error', e);
    return null;
  }
}

function saveTasks(tasks) {
  try {
    const json = JSON.stringify(tasks);
    localStorage.setItem(TASKS_KEY, json);
  } catch (e) {
    console.error('[TaskStorage] saveTasks: write error', e);
  }
}

function loadSections() {
  try {
    const raw = localStorage.getItem(SECTIONS_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveSections(sections) {
  try {
    localStorage.setItem(SECTIONS_KEY, JSON.stringify(sections));
  } catch {
    // storage full or unavailable
  }
}

function getSchemaVersion() {
  try {
    return parseInt(localStorage.getItem(SCHEMA_VERSION_KEY) || '1', 10);
  } catch {
    return 1;
  }
}

function setSchemaVersion(v) {
  try {
    localStorage.setItem(SCHEMA_VERSION_KEY, String(v));
  } catch {
    // ignore
  }
}

function migrateData(tasks, sections) {
  const version = getSchemaVersion();

  if (version < 2) {
    // Schema v2: Add sectionId to tasks, create default "General" section per date
    const dateGroups = {};
    const migratedTasks = (tasks || []).map((t) => {
      const date = t.date || 'unknown';
      if (!dateGroups[date]) {
        dateGroups[date] = true;
      }
      return {
        ...t,
        sectionId: t.sectionId || null,
        time: t.time || '',
        createdAt: t.createdAt || Date.now(),
        updatedAt: t.updatedAt || Date.now(),
        order: t.order || Date.now(),
      };
    });

    // Create a default "General" section for each date that has tasks
    const dates = [...new Set(migratedTasks.map((t) => t.date))];
    const defaultSections = [];
    let sectionIdCounter = Date.now();
    const sectionMap = {};

    for (const date of dates) {
      const generalId = sectionIdCounter++;
      sectionMap[date] = generalId;
      defaultSections.push({
        id: generalId,
        title: 'General',
        date,
        order: 0,
        isDefault: true,
      });
    }

    // Assign tasks without a sectionId to the "General" section of their date
    const finalTasks = migratedTasks.map((t) => {
      if (!t.sectionId && sectionMap[t.date]) {
        return { ...t, sectionId: sectionMap[t.date] };
      }
      return t;
    });

    // Also ensure any existing sections are preserved
    const existingSections = sections || [];

    const mergedSections = [...existingSections];
    for (const ds of defaultSections) {
      const alreadyExists = mergedSections.some(
        (s) => s.date === ds.date && s.title === ds.title
      );
      if (!alreadyExists) {
        mergedSections.push(ds);
      }
    }

    // Assign tasks to existing "General" sections if they have sectionId null
    const finalTasks2 = finalTasks.map((t) => {
      if (!t.sectionId) {
        const gen = mergedSections.find(
          (s) => s.date === t.date && s.title === 'General'
        );
        if (gen) {
          return { ...t, sectionId: gen.id };
        }
      }
      return t;
    });

    setSchemaVersion(2);
    // Fall through to v3 migration
    return migrateData(finalTasks2, mergedSections);
  }

  if (version < 3) {
    // Schema v3: Add reminder field to tasks (0 = at time, 5/10/15/30/60 = minutes before)
    const migratedTasks = (tasks || []).map((t) => ({
      ...t,
      reminder: t.reminder !== undefined ? t.reminder : 0,
    }));

    setSchemaVersion(3);
    // Fall through to v4 migration
    return migrateData(migratedTasks, sections || []);
  }

  if (version < 4) {
    // Schema v4: Add recurrence field and completedDates to tasks
    const migratedTasks = (tasks || []).map((t) => ({
      ...t,
      recurrence: t.recurrence || { type: 'none' },
      completedDates: t.completedDates || {},
    }));

    setSchemaVersion(4);
    // Fall through to v5 migration
    return migrateData(migratedTasks, sections || []);
  }

  if (version < 5) {
    // Schema v5: Add tags field to tasks (array of strings, deduped/trimmed)
    const migratedTasks = (tasks || []).map((t) => ({
      ...t,
      tags: sanitizeTags(t.tags),
    }));

    setSchemaVersion(5);
    // Fall through to v6 migration
    return migrateData(migratedTasks, sections || []);
  }

  if (version < 6) {
    // Schema v6: Add subtasks field to tasks (array of checklist items)
    const migratedTasks = (tasks || []).map((t) => ({
      ...t,
      subtasks: normalizeSubtasks(t.subtasks),
    }));

    setSchemaVersion(6);
    // Fall through to v7 migration
    return migrateData(migratedTasks, sections || []);
  }

  if (version < 7) {
    // Schema v7: Add the "sequential" flag to sections (off unless it was set)
    const migratedSections = (sections || []).map((s) => ({
      ...s,
      sequential: s.sequential === true,
    }));

    setSchemaVersion(CURRENT_SCHEMA_VERSION);
    return { tasks: tasks || [], sections: migratedSections };
  }

  return { tasks: tasks || [], sections: sections || [] };
}

export {
  loadTasks,
  saveTasks,
  loadSections,
  saveSections,
  migrateData,
  getSchemaVersion,
};
