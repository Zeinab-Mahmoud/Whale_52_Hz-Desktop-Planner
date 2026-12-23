import { useState, useRef, useEffect, useCallback } from 'react';
import { Circle, Check, Pencil, Trash2, ChevronUp, ChevronDown, Clock, AlertTriangle, Flag, Repeat } from 'lucide-react';
import { formatTimeDisplay } from '../utils/timeUtils';
import { isTaskOverdue } from '../utils/reminderManager';
import { addTag, removeTag, sanitizeTags, tagsEqual } from '../utils/tagUtils';
import {
  addSubtask,
  updateSubtaskTitle,
  toggleSubtask,
  removeSubtask,
  getSubtaskProgress,
} from '../utils/subtaskUtils';
import TimePicker from './TimePicker';
import { PRIORITY_LABELS, RECURRENCE_LABELS } from '../utils/labels';

function TaskItem({ task, onToggle, onDelete, onEdit, onMoveUp, onMoveDown, isFirst, isLast, locked = false }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editTime, setEditTime] = useState(task.time || '');
  const [editPriority, setEditPriority] = useState(task.priority || 'none');
  const [editRecurrence, setEditRecurrence] = useState(task.recurrence?.type || 'none');
  const [editTags, setEditTags] = useState(() => sanitizeTags(task.tags));
  const [tagInput, setTagInput] = useState('');
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showSubtasks, setShowSubtasks] = useState(false);
  const [subtaskInput, setSubtaskInput] = useState('');
  const [editingSubtaskId, setEditingSubtaskId] = useState(null);
  const [editingSubtaskTitle, setEditingSubtaskTitle] = useState('');
  const inputRef = useRef(null);
  const containerRef = useRef(null);
  const editTitleRef = useRef(editTitle);
  const editTimeRef = useRef(editTime);
  const pendingSaveRef = useRef(false);

  useEffect(() => {
    editTitleRef.current = editTitle;
  }, [editTitle]);

  useEffect(() => {
    editTimeRef.current = editTime;
  }, [editTime]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  useEffect(() => {
    if (!isEditing) {
      setEditTitle(task.title);
      setEditTime(task.time || '');
      setEditPriority(task.priority || 'none');
      setEditRecurrence(task.recurrence?.type || 'none');
      setEditTags(sanitizeTags(task.tags));
      setTagInput('');
    }
  }, [task.title, task.time, task.priority, task.recurrence, task.tags, isEditing]);

  const handleAddTag = () => {
    const value = tagInput;
    setEditTags((prev) => addTag(prev, value));
    setTagInput('');
  };

  const handleRemoveTag = (tag) => {
    setEditTags((prev) => removeTag(prev, tag));
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      handleAddTag();
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      setTagInput('');
    }
  };

  const handleSave = useCallback(() => {
    pendingSaveRef.current = false;
    const title = editTitleRef.current;
    const time = editTimeRef.current;
    const priority = editPriority;
    const recurrence = editRecurrence;
    const trimmed = title.trim();
    const updates = {};
    let changed = false;

    if (trimmed && trimmed !== task.title) {
      updates.title = trimmed;
      changed = true;
    }
    if (time !== (task.time || '')) {
      updates.time = time;
      changed = true;
    }
    if (priority !== (task.priority || 'none')) {
      updates.priority = priority;
      changed = true;
    }
    if (recurrence !== (task.recurrence?.type || 'none')) {
      updates.recurrence = { type: recurrence };
      changed = true;
    }
    const nextTags = sanitizeTags(editTags);
    if (!tagsEqual(nextTags, task.tags)) {
      updates.tags = nextTags;
      changed = true;
    }

    if (changed) {
      onEdit(task.id, updates);
    }
    setIsEditing(false);
    setShowTimePicker(false);
    setTagInput('');
  }, [task, onEdit, editPriority, editRecurrence, editTags]);

  const handleContainerBlur = useCallback((e) => {
    if (!containerRef.current) return;
    if (containerRef.current.contains(e.relatedTarget)) return;
    if (showTimePicker) {
      pendingSaveRef.current = true;
      return;
    }
    handleSave();
  }, [handleSave, showTimePicker]);

  useEffect(() => {
    if (pendingSaveRef.current && !showTimePicker) {
      handleSave();
    }
  }, [showTimePicker, handleSave]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !showTimePicker) {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      setEditTitle(task.title);
      setEditTime(task.time || '');
      setEditPriority(task.priority || 'none');
      setEditRecurrence(task.recurrence?.type || 'none');
      setEditTags(sanitizeTags(task.tags));
      setTagInput('');
      setShowTimePicker(false);
      setIsEditing(false);
    }
  };

  const subtasks = Array.isArray(task.subtasks) ? task.subtasks : [];
  const subtaskProgress = getSubtaskProgress(subtasks);

  const handleAddSubtask = (e) => {
    e.preventDefault();
    const next = addSubtask(subtasks, subtaskInput);
    if (next !== subtasks) onEdit(task.id, { subtasks: next });
    setSubtaskInput('');
  };

  const handleSubtaskAddKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      setSubtaskInput('');
    }
  };

  const handleToggleSubtask = (id) => {
    onEdit(task.id, { subtasks: toggleSubtask(subtasks, id) });
  };

  const handleRemoveSubtask = (id) => {
    onEdit(task.id, { subtasks: removeSubtask(subtasks, id) });
  };

  const startEditSubtask = (st) => {
    setEditingSubtaskId(st.id);
    setEditingSubtaskTitle(st.title);
  };

  const cancelEditSubtask = () => {
    setEditingSubtaskId(null);
    setEditingSubtaskTitle('');
  };

  const commitEditSubtask = () => {
    if (editingSubtaskId === null) return;
    const next = updateSubtaskTitle(subtasks, editingSubtaskId, editingSubtaskTitle);
    if (next !== subtasks) onEdit(task.id, { subtasks: next });
    setEditingSubtaskId(null);
    setEditingSubtaskTitle('');
  };

  const handleSubtaskEditKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitEditSubtask();
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      cancelEditSubtask();
    }
  };

  const startEditing = () => {
    setEditTitle(task.title);
    setEditTime(task.time || '');
    setEditPriority(task.priority || 'none');
    setEditRecurrence(task.recurrence?.type || 'none');
    setEditTags(sanitizeTags(task.tags));
    setTagInput('');
    setShowTimePicker(false);
    setIsEditing(true);
  };

  const PRIORITY_LEVELS = ['none', 'low', 'medium', 'high'];
  const cyclePriority = () => {
    const currentIdx = PRIORITY_LEVELS.indexOf(editPriority);
    setEditPriority(PRIORITY_LEVELS[(currentIdx + 1) % PRIORITY_LEVELS.length]);
  };

  const RECURRENCE_LEVELS = ['none', 'daily', 'weekly', 'monthly'];
  const cycleRecurrence = () => {
    const currentIdx = RECURRENCE_LEVELS.indexOf(editRecurrence);
    setEditRecurrence(RECURRENCE_LEVELS[(currentIdx + 1) % RECURRENCE_LEVELS.length]);
  };

  const overdue = isTaskOverdue(task);

  if (isEditing) {
    return (
      <div className="task-item editing" ref={containerRef} onBlur={handleContainerBlur}>
        <button
          className="task-checkbox"
          onClick={() => onToggle(task.id)}
          aria-label={task.completed ? 'شيل علامة الإنجاز' : 'علّم كمنجزة'}
        >
          {task.completed ? (
            <Check size={14} strokeWidth={2.5} />
          ) : (
            <Circle size={14} strokeWidth={1.5} />
          )}
        </button>
        <input
          ref={inputRef}
          type="text"
          className="task-edit-input"
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={100}
        />
        <div className="task-edit-controls">
          <div className="task-edit-time">
            {showTimePicker ? (
              <TimePicker
                value={editTime}
                onChange={(time) => {
                  editTimeRef.current = time;
                  setEditTime(time);
                  pendingSaveRef.current = true;
                  setShowTimePicker(false);
                }}
                onCancel={() => setShowTimePicker(false)}
                timeRef={editTimeRef}
              />
            ) : (
              <button
                className="task-time-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowTimePicker(true);
                }}
                title="حدد الوقت"
                type="button"
              >
                <Clock size={12} strokeWidth={1.5} />
                <span>{editTime ? formatTimeDisplay(editTime) : 'الوقت'}</span>
              </button>
            )}
          </div>
          <button
            className={`task-priority-btn priority-${editPriority}`}
            onClick={(e) => { e.stopPropagation(); cyclePriority(); }}
            title={`الأولوية: ${PRIORITY_LABELS[editPriority]}`}
            type="button"
          >
            <Flag size={11} strokeWidth={1.5} />
          </button>
          <button
            className={`task-recurrence-btn recurrence-${editRecurrence}`}
            onClick={(e) => { e.stopPropagation(); cycleRecurrence(); }}
            title={`التكرار: ${RECURRENCE_LABELS[editRecurrence]}`}
            type="button"
          >
            <Repeat size={11} strokeWidth={1.5} />
          </button>
          <button
            className="task-priority-btn"
            onClick={(e) => { e.stopPropagation(); onMoveUp(task.id); }}
            disabled={isFirst || locked}
            title="فوق"
            type="button"
          >
            <ChevronUp size={11} strokeWidth={2} />
          </button>
          <button
            className="task-priority-btn"
            onClick={(e) => { e.stopPropagation(); onMoveDown(task.id); }}
            disabled={isLast || locked}
            title="تحت"
            type="button"
          >
            <ChevronDown size={11} strokeWidth={2} />
          </button>
        </div>
        <button className="task-action save" onClick={handleSave} aria-label="حفظ">
          <Check size={13} strokeWidth={2} />
        </button>
        <div className="tag-editor-row">
          <span className="tag-editor-label">تاجات</span>
          {editTags.map((tag) => (
            <span key={tag} className="tag-chip">
              <span className="tag-chip-text">{tag}</span>
              <button
                type="button"
                className="tag-chip-remove"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleRemoveTag(tag)}
                aria-label={`امسح التاج ${tag}`}
              >
                &times;
              </button>
            </span>
          ))}
          <input
            type="text"
            className="tag-input"
            placeholder="+ أضف تاج"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleTagKeyDown}
            maxLength={30}
            aria-label="أضف تاج"
          />
        </div>
      </div>
    );
  }

  return (
    <>
    <div
      className={`task-item ${task.completed ? 'completed' : ''} ${overdue ? 'overdue' : ''} ${locked ? 'locked' : ''}`}
    >
      <button
        className="task-checkbox"
        onClick={() => onToggle(task.id)}
        disabled={locked}
        aria-label={task.completed ? 'شيل علامة الإنجاز' : 'علّم كمنجزة'}
        title={locked ? 'اليوم ده مقفول لحد ما تخلصي اليوم اللي قبله' : undefined}
      >
        {task.completed ? (
          <Check size={14} strokeWidth={2.5} />
        ) : (
          <Circle size={14} strokeWidth={1.5} />
        )}
      </button>
      <span className="task-title" onClick={startEditing} title="اضغط للتعديل">
        {task.title}
      </span>
      {task.tags && task.tags.length > 0 && (
        <span className="task-tags">
          {task.tags.map((tag) => (
            <span key={tag} className="task-tag" title={`تاج: ${tag}`}>
              {tag}
            </span>
          ))}
        </span>
      )}
      {task.priority && task.priority !== 'none' && (
        <span className={`task-priority-badge priority-${task.priority}`} title={`الأولوية: ${PRIORITY_LABELS[task.priority] || task.priority}`}>
          <Flag size={9} strokeWidth={2} />
        </span>
      )}
      {task.recurrence && task.recurrence.type !== 'none' && (
        <span className={`task-recurrence-badge recurrence-${task.recurrence.type}`} title={`التكرار: ${RECURRENCE_LABELS[task.recurrence.type] || task.recurrence.type}`}>
          <Repeat size={9} strokeWidth={2} />
        </span>
      )}
      {overdue && (
        <span className="task-overdue-badge" title="متأخرة">
          <AlertTriangle size={10} strokeWidth={2} />
        </span>
      )}
      {task.time ? (
        <span className="task-time" onClick={startEditing} title="اضغط لتعديل الوقت">
          {formatTimeDisplay(task.time)}
        </span>
      ) : null}
      <button
        type="button"
        className="task-subtasks-toggle"
        onClick={() => setShowSubtasks((v) => !v)}
        title="مهام فرعية"
        aria-label="إظهار المهام الفرعية"
        aria-expanded={showSubtasks}
      >
        <span className={`subtask-caret ${showSubtasks ? 'open' : ''}`} />
        {subtaskProgress.total > 0 && (
          <span className="task-subtasks-count">
            {subtaskProgress.done}/{subtaskProgress.total}
          </span>
        )}
      </button>
      <div className="task-actions">
        <button className="task-action edit" onClick={startEditing} aria-label="تعديل المهمة">
          <Pencil size={12} strokeWidth={1.5} />
        </button>
        <button className="task-action delete" onClick={() => onDelete(task.id)} aria-label="حذف المهمة">
          <Trash2 size={12} strokeWidth={1.5} />
        </button>
      </div>
    </div>

    {showSubtasks && (
      <div className="task-subtasks-panel">
        {subtasks.length > 0 && (
          <div className="subtask-list">
            {subtasks.map((st) => (
              <div className="subtask-row" key={st.id}>
                <button
                  type="button"
                  className={`subtask-check ${st.completed ? 'checked' : ''}`}
                  onClick={() => handleToggleSubtask(st.id)}
                  aria-label={st.completed ? 'شيل علامة إنجاز المهمة الفرعية' : 'علّم المهمة الفرعية كمنجزة'}
                >
                  {st.completed && <Check size={9} strokeWidth={3} />}
                </button>
                {editingSubtaskId === st.id ? (
                  <input
                    type="text"
                    className="subtask-edit-input"
                    value={editingSubtaskTitle}
                    onChange={(e) => setEditingSubtaskTitle(e.target.value)}
                    onKeyDown={handleSubtaskEditKeyDown}
                    onBlur={commitEditSubtask}
                    autoFocus
                    maxLength={80}
                  />
                ) : (
                  <span
                    className={`subtask-title ${st.completed ? 'done' : ''}`}
                    onDoubleClick={() => startEditSubtask(st)}
                    title="دبل كليك للتعديل"
                  >
                    {st.title}
                  </span>
                )}
                <div className="subtask-actions">
                  <button
                    type="button"
                    className="subtask-action edit"
                    onClick={() => startEditSubtask(st)}
                    aria-label="تعديل المهمة الفرعية"
                  >
                    <Pencil size={9} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    className="subtask-action delete"
                    onClick={() => handleRemoveSubtask(st.id)}
                    aria-label="حذف المهمة الفرعية"
                  >
                    <Trash2 size={9} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        <form className="subtask-add" onSubmit={handleAddSubtask}>
          <input
            type="text"
            className="subtask-add-input"
            placeholder="+ أضف مهمة فرعية"
            value={subtaskInput}
            onChange={(e) => setSubtaskInput(e.target.value)}
            onKeyDown={handleSubtaskAddKeyDown}
            maxLength={80}
            aria-label="أضف مهمة فرعية"
          />
          <button type="submit" className="subtask-add-btn" aria-label="أكد المهمة الفرعية">
            <Check size={11} strokeWidth={2} />
          </button>
        </form>
        {subtaskProgress.total > 0 && (
          <span className="subtask-progress-text">
            {subtaskProgress.done}/{subtaskProgress.total}
          </span>
        )}
      </div>
    )}
    </>
  );
}

export default TaskItem;
