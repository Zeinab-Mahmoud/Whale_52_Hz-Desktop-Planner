import { useState, useRef, useEffect } from 'react';
import { Plus, Check, X } from 'lucide-react';

function AddSection({ onAdd, dateKey }) {
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (isAdding && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isAdding]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (trimmed) {
      onAdd(trimmed, dateKey);
      setTitle('');
      setIsAdding(false);
    }
  };

  const handleCancel = () => {
    setTitle('');
    setIsAdding(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') handleCancel();
  };

  if (isAdding) {
    return (
      <form className="add-section-form" onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          type="text"
          className="add-section-input"
          placeholder="اسم القسم"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={50}
        />
        <button type="submit" className="add-section-confirm" aria-label="أضف قسم">
          <Check size={14} strokeWidth={2} />
        </button>
        <button type="button" className="add-section-cancel" onClick={handleCancel} aria-label="إلغاء">
          <X size={14} strokeWidth={2} />
        </button>
      </form>
    );
  }

  return (
    <button className="add-section-button" onClick={() => setIsAdding(true)}>
      <Plus size={13} strokeWidth={2} />
      <span>أضف قسم</span>
    </button>
  );
}

export default AddSection;
