function sanitizeTag(raw) {
  if (typeof raw !== 'string') return '';
  return raw.trim();
}

function sanitizeTags(value) {
  if (!Array.isArray(value)) return [];
  const result = [];
  const seen = new Set();
  for (const item of value) {
    const s = sanitizeTag(item);
    if (!s) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(s);
  }
  return result;
}

function addTag(tags, raw) {
  const list = sanitizeTags(tags);
  const s = sanitizeTag(raw);
  if (!s) return list;
  const key = s.toLowerCase();
  if (list.some((t) => t.toLowerCase() === key)) return list;
  return [...list, s];
}

function removeTag(tags, raw) {
  const s = sanitizeTag(raw);
  if (!s) return sanitizeTags(tags);
  const key = s.toLowerCase();
  return sanitizeTags(tags).filter((t) => t.toLowerCase() !== key);
}

function hasTag(tags, raw) {
  const s = sanitizeTag(raw);
  if (!s) return false;
  const key = s.toLowerCase();
  return sanitizeTags(tags).some((t) => t.toLowerCase() === key);
}

function tagsEqual(a, b) {
  const x = sanitizeTags(a);
  const y = sanitizeTags(b);
  if (x.length !== y.length) return false;
  const yKeys = new Set(y.map((t) => t.toLowerCase()));
  return x.every((t) => yKeys.has(t.toLowerCase()));
}

function collectTags(tasks) {
  const map = new Map();
  const list = Array.isArray(tasks) ? tasks : [];
  for (const task of list) {
    if (!task) continue;
    const tags = Array.isArray(task.tags) ? task.tags : [];
    for (const raw of tags) {
      const s = sanitizeTag(raw);
      if (!s) continue;
      const key = s.toLowerCase();
      if (!map.has(key)) map.set(key, s);
    }
  }
  return [...map.values()].sort((a, b) =>
    a.toLowerCase().localeCompare(b.toLowerCase())
  );
}

function taskHasAllTags(taskTags, filterTags) {
  const wanted = sanitizeTags(filterTags);
  if (wanted.length === 0) return true;
  const owned = new Set(sanitizeTags(taskTags).map((t) => t.toLowerCase()));
  return wanted.every((t) => owned.has(t.toLowerCase()));
}

export {
  sanitizeTag,
  sanitizeTags,
  addTag,
  removeTag,
  hasTag,
  tagsEqual,
  collectTags,
  taskHasAllTags,
};
