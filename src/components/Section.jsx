import { useState, useRef, useEffect, useCallback } from 'react';
import { Pencil, Trash2, Plus, Check, X, Clock, ArrowUpDown, Flag, Repeat, Tag, Lock } from 'lucide-react';
import TaskItem from './TaskItem';
import TimePicker from './TimePicker';
import { formatTimeDisplay } from '../utils/timeUtils';
import { sortByTime, sortByStatus } from '../utils/reminderManager';
import { addTag, removeTag } from '../utils/tagUtils';
import { formatArabicDayLabel } from '../utils/dateUtils';
import { PRIORITY_LABELS, RECURRENCE_LABELS, SORT_LABELS } from '../utils/labels';

function Section({
  section,
  tasks,
  onToggle,
  onDelete,
  onEdit,
  onMoveTask,
  onAddTask,
  onEditSection,
  onDeleteSection,
  onToggleSequential,
  focusTaskInput,
  lock,
}) {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleValue, setTitleValue] = useState(section.title);
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskTime, setNewTaskTime] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState('none');
  const [newTaskRecurrence, setNewTaskRecurrence] = useState('none');
  const [newTaskTags, setNewTaskTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [showTagInput, setShowTagInput] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sortMode, setSortMode] = useState('manual');
  const titleInputRef = useRef(null);
  const taskInputRef = useRef(null);
  const addFormRef = useRef(null);
  const newTaskTitleRef = useRef('');
  const newTaskTimeRef = useRef('');
  const newTaskPriorityRef = useRef('none');
  const newTaskRecurrenceRef = useRef('none');
  const newTaskTagsRef = useRef([]);

  useEffect(() => {
    if (isEditingTitle && titleInputRef.current) {
      titleInputRef.current.focus();
      titleInputRef.current.select();
    }
  }, [isEditingTitle]);

  useEffect(() => {
    if (isAddingTask && taskInputRef.current) {
      taskInputRef.current.focus();
    }
  }, [isAddingTask]);

  useEffect(() => {
    if (focusTaskInput) {
      setIsAddingTask(true);
    }
  }, [focusTaskInput]);

  const handleSaveTitle = () => {
    const trimmed = titleValue.trim();
    if (trimmed && trimmed !== section.title) {
      onEditSection(section.id, trimmed);
    } else {
      setTitleValue(section.title);
    }
    setIsEditingTitle(false);
  };

  const handleTitleKeyDown = (e) => {
    if (e.key === 'Enter') handleSaveTitle();
    else if (e.key === 'Escape') {
      setTitleValue(section.title);
      setIsEditingTitle(false);
    }
  };

  useEffect(() => {
    newTaskTitleRef.current = newTaskTitle;
  }, [newTaskTitle]);

  useEffect(() => {
    newTaskTimeRef.current = newTaskTime;
  }, [newTaskTime]);

  useEffect(() => {
    newTaskPriorityRef.current = newTaskPriority;
  }, [newTaskPriority]);

  useEffect(() => {
    newTaskRecurrenceRef.current = newTaskRecurrence;
  }, [newTaskRecurrence]);

  useEffect(() => {
    newTaskTagsRef.current = newTaskTags;
  }, [newTaskTags]);

  const handleAddTag = useCallback(() => {
    const value = tagInput;
    setNewTaskTags((prev) => {
      const next = addTag(prev, value);
      newTaskTagsRef.current = next;
      return next;
    });
    setTagInput('');
  }, [tagInput]);

  const handleRemoveTag = useCallback((tag) => {
    setNewTaskTags((prev) => {
      const next = removeTag(prev, tag);
      newTaskTagsRef.current = next;
      return next;
    });
  }, []);

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      handleAddTag();
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      setTagInput('');
      setShowTagInput(false);
    }
  };

  const resetTaskTags = useCallback(() => {
    newTaskTagsRef.current = [];
    setNewTaskTags([]);
    setTagInput('');
    setShowTagInput(false);
  }, []);

  const submitNewTask = useCallback(() => {
    const title = newTaskTitleRef.current;
    const time = newTaskTimeRef.current;
    const priority = newTaskPriorityRef.current;
    const recurrence = newTaskRecurrenceRef.current;
    const tags = newTaskTagsRef.current;
    const trimmed = title.trim();
    if (trimmed) {
      const recurrenceObj = recurrence !== 'none' ? { type: recurrence } : { type: 'none' };
      onAddTask(trimmed, time, section.date, section.id, priority, recurrenceObj, tags);
      setNewTaskTitle('');
      setNewTaskTime('');
      setNewTaskPriority('none');
      setNewTaskRecurrence('none');
      resetTaskTags();
      setShowTimePicker(false);
      setIsAddingTask(false);
    }
  }, [section.date, section.id, onAddTask, resetTaskTags]);

  const handleAddTask = (e) => {
    e.preventDefault();
    submitNewTask();
  };

  const handleAddTaskBlur = useCallback((e) => {
    if (!addFormRef.current) return;
    if (addFormRef.current.contains(e.relatedTarget)) return;
    if (newTaskTitleRef.current.trim()) {
      submitNewTask();
    } else {
      resetTaskTags();
      setIsAddingTask(false);
    }
  }, [submitNewTask, resetTaskTags]);

  const handleTaskKeyDown = (e) => {
    if (e.key === 'Escape') {
      setNewTaskTitle('');
      setNewTaskTime('');
      setNewTaskPriority('none');
      resetTaskTags();
      setShowTimePicker(false);
      setIsAddingTask(false);
    }
  };

  const handleDeleteSection = () => {
    if (confirmDelete) {
      onDeleteSection(section.id);
      setConfirmDelete(false);
    } else {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
    }
  };

  const cycleSortMode = () => {
    const modes = ['manual', 'time', 'status'];
    const currentIdx = modes.indexOf(sortMode);
    setSortMode(modes[(currentIdx + 1) % modes.length]);
  };

  const PRIORITY_LEVELS = ['none', 'low', 'medium', 'high'];
  const cyclePriority = () => {
    const currentIdx = PRIORITY_LEVELS.indexOf(newTaskPriority);
    setNewTaskPriority(PRIORITY_LEVELS[(currentIdx + 1) % PRIORITY_LEVELS.length]);
  };

  const RECURRENCE_LEVELS = ['none', 'daily', 'weekly', 'monthly'];
  const RECURRENCE_ICONS = { none: '○', daily: '↻', weekly: '↻', monthly: '↻' };
  const cycleRecurrence = () => {
    const currentIdx = RECURRENCE_LEVELS.indexOf(newTaskRecurrence);
    setNewTaskRecurrence(RECURRENCE_LEVELS[(currentIdx + 1) % RECURRENCE_LEVELS.length]);
  };

  const sortedTasks = (() => {
    if (sortMode === 'time') return sortByTime(tasks);
    if (sortMode === 'status') return sortByStatus(tasks);
    return tasks;
  })();

  const completedCount = tasks.filter((t) => t.completed).length;
  const totalCount = tasks.length;

  const isLocked = Boolean(lock && lock.locked);
  const earlierLabel = isLocked ? formatArabicDayLabel(lock.earlierDate) : '';
  const lockText =
    earlierLabel === 'النهاردة'
      ? 'بكرة مقفول لحد ما تخلصي النهاردة'
      : `مقفول لحد ما تخلصي ${earlierLabel}`;

  return (
    <div className="section">
      <div className="section-header">
        {isEditingTitle ? (
          <input
            ref={titleInputRef}
            type="text"
            className="section-title-input"
            value={titleValue}
            onChange={(e) => setTitleValue(e.target.value)}
            onKeyDown={handleTitleKeyDown}
            onBlur={handleSaveTitle}
            maxLength={50}
          />
        ) : (
          <span
            className="section-title"
            onClick={() => setIsEditingTitle(true)}
            title="اضغط لتعديل القسم"
          >
            {section.title}
          </span>
        )}

        <span className="section-count">
          {totalCount > 0 ? `${completedCount}/${totalCount}` : ''}
        </span>

        <button
          type="button"
          className={`section-seq ${section.sequential ? 'on' : ''}`}
          onClick={() => onToggleSequential(section.id)}
          aria-pressed={Boolean(section.sequential)}
          title={
            section.sequential
              ? 'متسلسل: اليوم اللي بعده مقفول لحد ما تخلصي'
              : 'خليها متسلسلة: اليوم اللي بعده يتقفل لحد ما تخلصي'
          }
        >
          متسلسل
        </button>

        <div className="section-actions">
          <button
            className={`section-action sort ${sortMode !== 'manual' ? 'active' : ''}`}
            onClick={cycleSortMode}
            title={`الترتيب: ${SORT_LABELS[sortMode]}`}
            aria-label="غيّر الترتيب"
          >
            <ArrowUpDown size={11} strokeWidth={1.5} />
          </button>
          <button
            className="section-action edit"
            onClick={() => setIsEditingTitle(true)}
            aria-label="تعديل القسم"
          >
            <Pencil size={11} strokeWidth={1.5} />
          </button>
          {!section.isDefault && (
            <button
              className={`section-action delete ${confirmDelete ? 'confirm' : ''}`}
              onClick={handleDeleteSection}
              aria-label={confirmDelete ? 'أكد الحذف' : 'حذف القسم'}
            >
              {confirmDelete ? (
                <Check size={11} strokeWidth={2} />
              ) : (
                <Trash2 size={11} strokeWidth={1.5} />
              )}
            </button>
          )}
        </div>
      </div>

      {isLocked && (
        <div className="section-lock">
          <Lock size={11} strokeWidth={2} />
          <span>{lockText}</span>
          <span className="section-lock-count">فاضل {lock.remaining}</span>
        </div>
      )}

      <div className="section-tasks">
        {tasks.length === 0 && !isAddingTask ? (
          <div className="section-empty">مفيش مهام لسه</div>
        ) : (
          sortedTasks.map((task, index) => (
            <TaskItem
              key={task.id}
              task={task}
              onToggle={onToggle}
              onDelete={onDelete}
              onEdit={onEdit}
              onMoveUp={() => onMoveTask(task.id, 'up', section.id)}
              onMoveDown={() => onMoveTask(task.id, 'down', section.id)}
              isFirst={index === 0}
              isLast={index === sortedTasks.length - 1}
              locked={isLocked}
            />
          ))
        )}
      </div>

      {isAddingTask ? (
        <form
          className="section-add-task"
          onSubmit={handleAddTask}
          ref={addFormRef}
          onBlur={handleAddTaskBlur}
        >
          <input
            ref={taskInputRef}
            type="text"
            className="section-task-input"
            placeholder="اسم المهمة"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            onKeyDown={handleTaskKeyDown}
            maxLength={100}
          />
          <div className="section-task-time-wrapper">
            {showTimePicker ? (
              <TimePicker
                value={newTaskTime}
                onChange={(time) => {
                  newTaskTimeRef.current = time;
                  setNewTaskTime(time);
                  setShowTimePicker(false);
                }}
                onCancel={() => setShowTimePicker(false)}
              />
            ) : (
              <button
                type="button"
                className="section-task-time-btn"
                onClick={() => setShowTimePicker(true)}
                title="حدد الوقت"
              >
                <Clock size={12} strokeWidth={1.5} />
                <span>{newTaskTime ? formatTimeDisplay(newTaskTime) : 'الوقت'}</span>
              </button>
            )}
          </div>
          <button
            type="button"
            className={`section-task-priority-btn priority-${newTaskPriority}`}
            onClick={cyclePriority}
            title={`الأولوية: ${PRIORITY_LABELS[newTaskPriority]}`}
          >
            <Flag size={11} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            className={`section-task-recurrence-btn recurrence-${newTaskRecurrence}`}
            onClick={cycleRecurrence}
            title={`التكرار: ${RECURRENCE_LABELS[newTaskRecurrence]}`}
          >
            <Repeat size={11} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            className={`section-task-tag-btn ${showTagInput || newTaskTags.length > 0 ? 'active' : ''}`}
            onClick={() => setShowTagInput((v) => !v)}
            title="تاجات"
            aria-label="إظهار التاجات"
          >
            <Tag size={11} strokeWidth={1.5} />
          </button>
          <button type="submit" className="section-task-confirm" aria-label="أضف مهمة">
            <Check size={13} strokeWidth={2} />
          </button>
          <button
            type="button"
            className="section-task-cancel"
            onClick={() => {
              setNewTaskTitle('');
              setNewTaskTime('');
              setNewTaskPriority('none');
              setNewTaskRecurrence('none');
              resetTaskTags();
              setShowTimePicker(false);
              setIsAddingTask(false);
            }}
            aria-label="إلغاء"
          >
            <X size={13} strokeWidth={2} />
          </button>
          {(showTagInput || newTaskTags.length > 0) && (
            <div className="tag-editor-row">
              <span className="tag-editor-label">تاجات</span>
              {newTaskTags.map((tag) => (
                <span key={tag} className="tag-chip">
                  <span className="tag-chip-text">{tag}</span>
                  <button
                    type="button"
                    className="tag-chip-remove"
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
          )}
        </form>
      ) : (
        <button
          className="section-add-btn"
          onClick={() => setIsAddingTask(true)}
        >
          <Plus size={12} strokeWidth={2} />
          <span>أضف مهمة</span>
        </button>
      )}
    </div>
  );
}

export default Section;
