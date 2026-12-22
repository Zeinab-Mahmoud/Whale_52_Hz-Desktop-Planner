function generateSubtaskId() {
  return `st_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeSubtasks(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const items = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const title = typeof item.title === 'string' ? item.title.trim() : '';
    if (!title) continue;
    let id;
    if (typeof item.id === 'string' && item.id.trim()) {
      id = item.id.trim();
    } else if (typeof item.id === 'number' && Number.isFinite(item.id)) {
      id = String(item.id);
    } else {
      id = generateSubtaskId();
    }
    if (seen.has(id)) continue;
    seen.add(id);
    items.push({
      id,
      title,
      completed: item.completed === true,
      order:
        typeof item.order === 'number' && Number.isFinite(item.order)
          ? item.order
          : Number.MAX_SAFE_INTEGER,
    });
  }
  items.sort((a, b) => a.order - b.order);
  return items.map((item, index) => ({ ...item, order: index }));
}

function addSubtask(list, raw) {
  const base = Array.isArray(list) ? list : [];
  const title = typeof raw === 'string' ? raw.trim() : '';
  if (!title) return base;
  const normalized = normalizeSubtasks(base);
  const maxOrder = normalized.length
    ? normalized[normalized.length - 1].order
    : -1;
  return [
    ...normalized,
    { id: generateSubtaskId(), title, completed: false, order: maxOrder + 1 },
  ];
}

function updateSubtaskTitle(list, id, raw) {
  const title = typeof raw === 'string' ? raw.trim() : '';
  if (!title) return list;
  if (!Array.isArray(list)) return list;
  let changed = false;
  const next = list.map((st) => {
    if (st.id !== id) return st;
    if (st.title === title) return st;
    changed = true;
    return { ...st, title };
  });
  return changed ? next : list;
}

function toggleSubtask(list, id) {
  if (!Array.isArray(list)) return list;
  let changed = false;
  const next = list.map((st) => {
    if (st.id !== id) return st;
    changed = true;
    return { ...st, completed: !st.completed };
  });
  return changed ? next : list;
}

function removeSubtask(list, id) {
  if (!Array.isArray(list)) return list;
  const next = list.filter((st) => st.id !== id);
  return next.length === list.length ? list : next;
}

function getSubtaskProgress(list) {
  const arr = Array.isArray(list) ? list : [];
  const total = arr.length;
  const done = arr.filter((st) => st && st.completed === true).length;
  return {
    done,
    total,
    percent: total > 0 ? Math.round((done / total) * 100) : 0,
  };
}

export {
  generateSubtaskId,
  normalizeSubtasks,
  addSubtask,
  updateSubtaskTitle,
  toggleSubtask,
  removeSubtask,
  getSubtaskProgress,
};
