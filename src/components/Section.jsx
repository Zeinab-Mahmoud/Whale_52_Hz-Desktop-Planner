import { useState, useRef, useEffect, useCallback } from 'react';
import { Pencil, Trash2, Plus, Check, X, Clock, ArrowUpDown, Flag, Repeat, Tag } from 'lucide-react';
import TaskItem from './TaskItem';
import TimePicker from './TimePicker';
import { formatTimeDisplay } from '../utils/timeUtils';
import { sortByTime, sortByStatus } from '../utils/reminderManager';
import { addTag, removeTag } from '../utils/tagUtils';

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
  focusTaskInput,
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
            title="Click to edit section"
          >
            {section.title}
          </span>
        )}

        <span className="section-count">
          {totalCount > 0 ? `${completedCount}/${totalCount}` : ''}
        </span>

        <div className="section-actions">
          <button
            className={`section-action sort ${sortMode !== 'manual' ? 'active' : ''}`}
            onClick={cycleSortMode}
            title={`Sort: ${sortMode}`}
            aria-label="Change sort mode"
          >
            <ArrowUpDown size={11} strokeWidth={1.5} />
          </button>
          <button
            className="section-action edit"
            onClick={() => setIsEditingTitle(true)}
            aria-label="Edit section"
          >
            <Pencil size={11} strokeWidth={1.5} />
          </button>
          {!section.isDefault && (
            <button
              className={`section-action delete ${confirmDelete ? 'confirm' : ''}`}
              onClick={handleDeleteSection}
              aria-label={confirmDelete ? 'Confirm delete' : 'Delete section'}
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

      <div className="section-tasks">
        {tasks.length === 0 && !isAddingTask ? (
          <div className="section-empty">No tasks yet</div>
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
            placeholder="Task name..."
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
                title="Set time"
              >
                <Clock size={12} strokeWidth={1.5} />
                <span>{newTaskTime ? formatTimeDisplay(newTaskTime) : 'Time'}</span>
              </button>
            )}
          </div>
          <button
            type="button"
            className={`section-task-priority-btn priority-${newTaskPriority}`}
            onClick={cyclePriority}
            title={`Priority: ${newTaskPriority}`}
          >
            <Flag size={11} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            className={`section-task-recurrence-btn recurrence-${newTaskRecurrence}`}
            onClick={cycleRecurrence}
            title={`Repeat: ${newTaskRecurrence}`}
          >
            <Repeat size={11} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            className={`section-task-tag-btn ${showTagInput || newTaskTags.length > 0 ? 'active' : ''}`}
            onClick={() => setShowTagInput((v) => !v)}
            title="Tags"
            aria-label="Toggle tags"
          >
            <Tag size={11} strokeWidth={1.5} />
          </button>
          <button type="submit" className="section-task-confirm" aria-label="Add task">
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
            aria-label="Cancel"
          >
            <X size={13} strokeWidth={2} />
          </button>
          {(showTagInput || newTaskTags.length > 0) && (
            <div className="tag-editor-row">
              <span className="tag-editor-label">Tags</span>
              {newTaskTags.map((tag) => (
                <span key={tag} className="tag-chip">
                  <span className="tag-chip-text">{tag}</span>
                  <button
                    type="button"
                    className="tag-chip-remove"
                    onClick={() => handleRemoveTag(tag)}
                    aria-label={`Remove tag ${tag}`}
                  >
                    &times;
                  </button>
                </span>
              ))}
              <input
                type="text"
                className="tag-input"
                placeholder="+ Add tag"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKeyDown}
                maxLength={30}
                aria-label="Add tag"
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
          <span>Add Task</span>
        </button>
      )}
    </div>
  );
}

export default Section;
