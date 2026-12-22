import { useState, useRef, useEffect } from 'react';
import { Plus, Check, X } from 'lucide-react';

function AddTask({ onAdd, dateKey }) {
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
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
      onAdd(trimmed, time.trim(), dateKey);
      setTitle('');
      setTime('');
      setIsAdding(false);
    }
  };

  const handleCancel = () => {
    setTitle('');
    setTime('');
    setIsAdding(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      handleCancel();
    }
  };

  if (isAdding) {
    return (
      <form className="add-task-form" onSubmit={handleSubmit}>
        <div className="add-task-fields">
          <input
            ref={inputRef}
            type="text"
            className="add-task-input title"
            placeholder="Task name..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={100}
          />
          <input
            type="text"
            className="add-task-input time"
            placeholder="Time (opt)"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={20}
          />
        </div>
        <div className="add-task-buttons">
          <button type="submit" className="add-task-confirm" aria-label="Add task">
            <Check size={14} strokeWidth={2} />
          </button>
          <button type="button" className="add-task-cancel" onClick={handleCancel} aria-label="Cancel">
            <X size={14} strokeWidth={2} />
          </button>
        </div>
      </form>
    );
  }

  return (
    <button className="add-task-button" onClick={() => setIsAdding(true)}>
      <Plus size={14} strokeWidth={2} />
      <span>Add Task</span>
    </button>
  );
}

export default AddTask;
