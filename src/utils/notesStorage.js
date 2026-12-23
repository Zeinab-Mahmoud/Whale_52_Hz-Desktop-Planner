const NOTES_KEY = '52hz-notes';

export function loadNotes() {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('Failed to load notes:', err);
    return [];
  }
}

export function saveNotes(notes) {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(Array.isArray(notes) ? notes : []));
  } catch (err) {
    console.warn('Failed to save notes:', err);
  }
}
