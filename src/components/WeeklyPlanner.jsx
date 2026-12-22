import { useState, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays, Clock, Check, Trash2, Pencil, ArrowUpDown, Flag } from 'lucide-react';
import { getShortDayName, dateToKey, isToday, formatDateLong } from '../utils/dateUtils';
import { isTaskOverdue, sortByTime } from '../utils/reminderManager';
import { formatTimeDisplay } from '../utils/timeUtils';
import TimePicker from './TimePicker';

function WeeklyPlanner({
  weekDays,
  weekStats,
  selectedDateKey,
  weekCompletedTotal,
  weekTaskTotal,
  weekOverdueTotal,
  weekRemainingTotal,
  isCurrentWeek,
  getTasksForDate,
  onToggle,
  onDelete,
  onEdit,
  onSelectDate,
  onPrevWeek,
  onNextWeek,
  onThisWeek,
}) {
  const todayKey = dateToKey(new Date());
  const [expandedDays, setExpandedDays] = useState(() => new Set([todayKey]));
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [editingTaskTimeId, setEditingTaskTimeId] = useState(null);
  const [editingTaskTime, setEditingTaskTime] = useState('');
  const [sortMode, setSortMode] = useState('time');
  const editingTaskTimeRef = useRef('');

  const progressPercent = weekTaskTotal > 0
    ? Math.round((weekCompletedTotal / weekTaskTotal) * 100) : 0;

  const hasAnyTasks = weekStats.some((d) => d.total > 0);

  const toggleDay = (dateKey) => {
    setExpandedDays((prev) => {
      const next = new Set(prev);
      if (next.has(dateKey)) next.delete(dateKey);
      else next.add(dateKey);
      return next;
    });
  };

  const cycleSortMode = () => {
    const modes = ['time', 'status', 'manual'];
    const currentIdx = modes.indexOf(sortMode);
    setSortMode(modes[(currentIdx + 1) % modes.length]);
  };

  const handleStartEdit = (task) => {
    setEditingTaskId(task.id);
    setEditingTitle(task.title);
  };

  const handleSaveEdit = (taskId) => {
    const trimmed = editingTitle.trim();
    if (trimmed) {
      onEdit(taskId, { title: trimmed });
    }
    setEditingTaskId(null);
    setEditingTitle('');
  };

  const handleEditKeyDown = (e, taskId) => {
    if (e.key === 'Enter') handleSaveEdit(taskId);
    else if (e.key === 'Escape') {
      setEditingTaskId(null);
      setEditingTitle('');
    }
  };

  const handleStartTimeEdit = (task) => {
    setEditingTaskTimeId(task.id);
    setEditingTaskTime(task.time || '');
    editingTaskTimeRef.current = task.time || '';
  };

  const handleTimeEditChange = (time) => {
    editingTaskTimeRef.current = time;
    if (editingTaskTimeId !== null) {
      onEdit(editingTaskTimeId, { time });
      setEditingTaskTimeId(null);
      setEditingTaskTime('');
    }
  };

  const handleTimeEditSave = useCallback(() => {
    if (editingTaskTimeId !== null) {
      const time = editingTaskTimeRef.current;
      onEdit(editingTaskTimeId, { time });
      setEditingTaskTimeId(null);
      setEditingTaskTime('');
    }
  }, [editingTaskTimeId, onEdit]);

  const handleTimeEditCancel = () => {
    setEditingTaskTimeId(null);
    setEditingTaskTime('');
  };

  const getSortedTasks = (tasks) => {
    if (sortMode === 'time') return sortByTime(tasks);
    if (sortMode === 'status') return [...tasks].sort((a, b) => a.completed === b.completed ? 0 : a.completed ? 1 : -1);
    return tasks;
  };

  if (!hasAnyTasks) {
    return (
      <div className="weekly-planner">
        <div className="week-nav">
          <button className="week-nav-btn" onClick={onPrevWeek} aria-label="Previous week">
            <ChevronLeft size={14} strokeWidth={2} />
          </button>
          <button
            className={`week-nav-label ${isCurrentWeek ? 'current' : ''}`}
            onClick={onThisWeek}
            aria-label="Go to current week"
          >
            <CalendarDays size={12} strokeWidth={1.5} />
            <span>{isCurrentWeek ? 'This Week' : 'Today'}</span>
          </button>
          <button className="week-nav-btn" onClick={onNextWeek} aria-label="Next week">
            <ChevronRight size={14} strokeWidth={2} />
          </button>
        </div>

        <div className="week-days">
          {weekStats.map((day) => {
            const today = isToday(day.dateKey);
            return (
              <button
                key={day.dateKey}
                className={`week-day ${today ? 'today' : ''}`}
                onClick={() => onSelectDate(day.date)}
              >
                <span className="week-day-name">{getShortDayName(day.date)}</span>
                <span className="week-day-num">{day.date.getDate()}</span>
              </button>
            );
          })}
        </div>

        <div className="weekly-empty">
          <span className="weekly-empty-text">No tasks scheduled this week</span>
          <button className="weekly-empty-btn" onClick={onThisWeek}>
            <CalendarDays size={12} strokeWidth={1.5} />
            <span>Go to Today</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="weekly-planner">
      <div className="week-nav">
        <button className="week-nav-btn" onClick={onPrevWeek} aria-label="Previous week">
          <ChevronLeft size={14} strokeWidth={2} />
        </button>
        <button
          className={`week-nav-label ${isCurrentWeek ? 'current' : ''}`}
          onClick={onThisWeek}
          aria-label="Go to current week"
        >
          <CalendarDays size={12} strokeWidth={1.5} />
          <span>{isCurrentWeek ? 'This Week' : 'Today'}</span>
        </button>
        <button className="week-nav-btn" onClick={onNextWeek} aria-label="Next week">
          <ChevronRight size={14} strokeWidth={2} />
        </button>
      </div>

      <div className="week-days">
        {weekStats.map((day) => {
          const isSelected = day.dateKey === selectedDateKey;
          const today = isToday(day.dateKey);
          return (
            <button
              key={day.dateKey}
              className={`week-day ${isSelected ? 'selected' : ''} ${today ? 'today' : ''}`}
              onClick={() => day.total === 0 ? onSelectDate(day.date) : toggleDay(day.dateKey)}
            >
              <span className="week-day-name">{getShortDayName(day.date)}</span>
              <span className="week-day-num">{day.date.getDate()}</span>
              <span className="week-day-stats">
                {day.total > 0 && (
                  <span className="week-day-stat">
                    {day.completed}/{day.total}
                  </span>
                )}
                {day.overdue > 0 && (
                  <span className="week-day-stat overdue">{day.overdue}!</span>
                )}
                {day.hasTimedTasks && (
                  <Clock size={8} strokeWidth={2} className="week-day-timed-icon" />
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="weekly-summary">
        <div className="weekly-summary-title">WEEKLY</div>
        <div className="weekly-summary-stats">
          <span className="weekly-stat">
            <span className="weekly-stat-num">{weekTaskTotal}</span> Tasks
          </span>
          <span className="weekly-stat">
            <span className="weekly-stat-num">{weekCompletedTotal}</span> Completed
          </span>
          <span className="weekly-stat">
            <span className="weekly-stat-num">{weekRemainingTotal}</span> Remaining
          </span>
          {weekOverdueTotal > 0 && (
            <span className="weekly-stat overdue">
              <span className="weekly-stat-num">{weekOverdueTotal}</span> Overdue
            </span>
          )}
        </div>
        <div className="weekly-progress">
          <div className="weekly-progress-bar">
            <div className="weekly-progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
          <span className="weekly-progress-text">{progressPercent}%</span>
        </div>
      </div>

      <div className="weekly-days">
        {weekStats.filter((day) => day.total > 0).map((day) => {
          const today = isToday(day.dateKey);
          const expanded = expandedDays.has(day.dateKey);
          const dayTasks = getTasksForDate(day.dateKey);
          const sortedTasks = getSortedTasks(dayTasks);
          const remaining = dayTasks.length - dayTasks.filter((t) => t.completed).length - day.overdue;

          return (
            <div key={day.dateKey} className={`week-day-card ${expanded ? 'expanded' : ''} ${today ? 'today' : ''}`}>
              <button
                className="week-day-card-header"
                onClick={() => toggleDay(day.dateKey)}
                aria-expanded={expanded}
              >
                <div className="week-day-card-info">
                  {today && <span className="today-badge">TODAY</span>}
                  <span className="week-day-card-name">{getShortDayName(day.date)}</span>
                  <span className="week-day-card-date">{formatDateLong(day.date)}</span>
                </div>
                <div className="week-day-card-stats">
                  {day.total > 0 && (
                    <span className="week-day-card-stat">{day.completed}/{day.total}</span>
                  )}
                  {day.overdue > 0 && (
                    <span className="week-day-card-stat overdue">{day.overdue} overdue</span>
                  )}
                  <span className={`expand-icon ${expanded ? 'expanded' : ''}`}>‹</span>
                </div>
              </button>

              {expanded && (
                <div className="week-day-card-content">
                  {dayTasks.length > 0 ? (
                    <>
                      <div className="weekly-tasks-header">
                        <button
                          className={`weekly-sort-btn ${sortMode !== 'time' ? 'active' : ''}`}
                          onClick={cycleSortMode}
                          title={`Sort: ${sortMode}`}
                        >
                          <ArrowUpDown size={10} strokeWidth={1.5} />
                          <span>{sortMode}</span>
                        </button>
                        <button
                          className="weekly-view-btn"
                          onClick={(e) => { e.stopPropagation(); onSelectDate(day.date); }}
                        >
                          View in Today
                        </button>
                      </div>
                      <div className="weekly-tasks">
                        {sortedTasks.map((task) => {
                          const overdue = isTaskOverdue(task);
                          return (
                            <div key={task.id} className={`weekly-task ${task.completed ? 'completed' : ''} ${overdue ? 'overdue' : ''}`}>
                              <button
                                className={`weekly-task-check ${task.completed ? 'checked' : ''}`}
                                onClick={() => onToggle(task.id)}
                                aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                              >
                                {task.completed && <Check size={9} strokeWidth={3} />}
                              </button>
                              {editingTaskId === task.id ? (
                                <input
                                  type="text"
                                  className="weekly-task-edit"
                                  value={editingTitle}
                                  onChange={(e) => setEditingTitle(e.target.value)}
                                  onKeyDown={(e) => handleEditKeyDown(e, task.id)}
                                  onBlur={() => handleSaveEdit(task.id)}
                                  autoFocus
                                  maxLength={100}
                                />
                              ) : (
                                <span className="weekly-task-title">{task.title}</span>
                              )}
                              {task.tags && task.tags.length > 0 && (
                                <span className="task-tags">
                                  {task.tags.map((tag) => (
                                    <span key={tag} className="task-tag" title={`Tag: ${tag}`}>
                                      {tag}
                                    </span>
                                  ))}
                                </span>
                              )}
                              {task.priority && task.priority !== 'none' && (
                                <span className={`weekly-task-priority priority-${task.priority}`} title={`Priority: ${task.priority}`}>
                                  <Flag size={8} strokeWidth={2} />
                                </span>
                              )}
                              {editingTaskTimeId === task.id ? (
                                <span className="weekly-task-time-edit">
                                  <TimePicker
                                    value={editingTaskTime}
                                    onChange={handleTimeEditChange}
                                    onCancel={handleTimeEditCancel}
                                  />
                                </span>
                              ) : task.time ? (
                                <span
                                  className="weekly-task-time"
                                  onClick={(e) => { e.stopPropagation(); handleStartTimeEdit(task); }}
                                  title="Click to edit time"
                                >
                                  {formatTimeDisplay(task.time)}
                                </span>
                              ) : null}
                              <div className="weekly-task-actions">
                                <button
                                  className="weekly-task-action"
                                  onClick={() => handleStartEdit(task)}
                                  title="Edit"
                                >
                                  <Pencil size={9} strokeWidth={1.5} />
                                </button>
                                <button
                                  className="weekly-task-action delete"
                                  onClick={() => onDelete(task.id)}
                                  title="Delete"
                                >
                                  <Trash2 size={9} strokeWidth={1.5} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="weekly-day-empty">No tasks</div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default WeeklyPlanner;
