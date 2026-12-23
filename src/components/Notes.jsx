import { useState } from 'react';
import { Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import { saveNotes } from '../utils/notesStorage';

function formatCreatedAt(ts) {
  try {
    return new Date(ts).toLocaleDateString('ar-EG-u-nu-latn', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch (err) {
    return new Date(ts).toLocaleDateString();
  }
}

function Notes({ notes, onChange }) {
  const [text, setText] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');

  const commit = (next) => {
    onChange(next);
    saveNotes(next);
  };

  const handleAdd = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    commit([
      {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        text: trimmed,
        createdAt: Date.now(),
      },
      ...notes,
    ]);
    setText('');
  };

  const handleDelete = (id) => {
    commit(notes.filter((n) => n.id !== id));
  };

  const startEdit = (note) => {
    setEditingId(note.id);
    setEditText(note.text);
  };

  const saveEdit = () => {
    const trimmed = editText.trim();
    if (!trimmed || editingId === null) {
      setEditingId(null);
      return;
    }
    commit(notes.map((n) => (n.id === editingId ? { ...n, text: trimmed } : n)));
    setEditingId(null);
    setEditText('');
  };

  const sorted = [...notes].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  return (
    <div className="notes-view">
      <form
        className="notes-add"
        onSubmit={(e) => {
          e.preventDefault();
          handleAdd();
        }}
      >
        <textarea
          className="notes-input"
          placeholder="اكتب ملاحظة…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          maxLength={2000}
        />
        <button type="submit" className="notes-add-btn" aria-label="أضف ملاحظة">
          <Plus size={13} strokeWidth={2} />
        </button>
      </form>

      {sorted.length === 0 ? (
        <div className="empty-state">
          <span className="empty-state-text">مفيش ملاحظات لسه</span>
          <span className="empty-state-sub">اكتب أول ملاحظة فوق ✨</span>
        </div>
      ) : (
        <div className="notes-list">
          {sorted.map((note) => (
            <div className="note-card" key={note.id}>
              {editingId === note.id ? (
                <div className="note-edit">
                  <textarea
                    className="notes-input"
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    rows={2}
                    maxLength={2000}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        saveEdit();
                      } else if (e.key === 'Escape') {
                        setEditingId(null);
                        setEditText('');
                      }
                    }}
                  />
                  <div className="note-edit-actions">
                    <button type="button" className="note-icon-btn save" onClick={saveEdit} aria-label="حفظ الملاحظة">
                      <Check size={12} strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      className="note-icon-btn"
                      onClick={() => {
                        setEditingId(null);
                        setEditText('');
                      }}
                      aria-label="إلغاء التعديل"
                    >
                      <X size={12} strokeWidth={2} />
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="note-text">{note.text}</div>
                  <div className="note-meta">
                    <span className="note-date">{formatCreatedAt(note.createdAt)}</span>
                    <span className="note-actions">
                      <button type="button" className="note-icon-btn" onClick={() => startEdit(note)} aria-label="تعديل الملاحظة">
                        <Pencil size={11} strokeWidth={1.5} />
                      </button>
                      <button type="button" className="note-icon-btn delete" onClick={() => handleDelete(note.id)} aria-label="حذف الملاحظة">
                        <Trash2 size={11} strokeWidth={1.5} />
                      </button>
                    </span>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Notes;
