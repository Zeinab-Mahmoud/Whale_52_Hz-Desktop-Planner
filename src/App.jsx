import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Plus, Flag, Repeat, Settings } from 'lucide-react';
import Clock from './components/Clock';
import Section from './components/Section';
import AddSection from './components/AddSection';
import WeeklyPlanner from './components/WeeklyPlanner';
import SearchFilter from './components/SearchFilter';
import SettingsPanel from './components/SettingsPanel';
import useTasks from './hooks/useTasks';
import { isToday, formatDateLong, isTomorrow, formatUpcomingDate } from './utils/dateUtils';
import { isTaskOverdue } from './utils/reminderManager';
import { formatTimeDisplay } from './utils/timeUtils';
import { collectTags, taskHasAllTags } from './utils/tagUtils';
import { loadSettings, saveSettings } from './utils/settingsStorage';

const DEFAULT_FILTERS = {
  status: 'all',
  priority: 'all',
  section: 'all',
  overdue: 'all',
  tags: [],
};

function App() {
  const [activeView, setActiveView] = useState('today');
  const [focusTaskInputSectionId, setFocusTaskInputSectionId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({
    status: 'all',
    priority: 'all',
    section: 'all',
    overdue: 'all',
    tags: [],
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [alarmSoundPath, setAlarmSoundPath] = useState(() => loadSettings().alarmSoundPath);
  const settingsWrapRef = useRef(null);

  const {
    selectedDaySections,
    selectedDayTasks,
    selectedCompletedCount,
    selectedTotalCount,
    selectedDate,
    selectedDateKey,
    allTasks,
    allSections,
    upcomingTasks,
    overdueTasks,
    weekDays,
    weekStats,
    weekCompletedTotal,
    weekTaskTotal,
    weekOverdueTotal,
    weekRemainingTotal,
    isCurrentWeek,
    addTask,
    toggleTask,
    deleteTask,
    editTask,
    moveTask,
    getTasksForDate,
    getTasksForSection,
    addSection,
    editSection,
    deleteSection,
    goToPreviousWeek,
    goToNextWeek,
    goToCurrentWeek,
    selectDate,
  } = useTasks();

  const isViewingToday = isToday(selectedDateKey);
  const dateLabel = isViewingToday ? 'TODAY' : formatDateLong(selectedDate);

  const overdueToday = isViewingToday ? overdueTasks.length : 0;
  const remainingToday = Math.max(0, selectedTotalCount - selectedCompletedCount - overdueToday);
  const progressPercent = selectedTotalCount > 0
    ? Math.round((selectedCompletedCount / selectedTotalCount) * 100) : 0;

  const tomorrowCount = upcomingTasks.filter((t) => isTomorrow(t.date)).length;
  const laterCount = upcomingTasks.length - tomorrowCount;

  const availableTags = useMemo(() => collectTags(allTasks), [allTasks]);

  const matchesSearch = useCallback((task) => {
    if (!searchQuery) return true;
    return task.title.toLowerCase().includes(searchQuery.toLowerCase());
  }, [searchQuery]);

  const matchesFilters = useCallback((task) => {
    if (filters.status === 'active' && task.completed) return false;
    if (filters.status === 'completed' && !task.completed) return false;
    if (filters.priority !== 'all' && (task.priority || 'none') !== filters.priority) return false;
    if (filters.section !== 'all' && task.sectionId !== filters.section) return false;
    if (filters.overdue === 'overdue' && !isTaskOverdue(task)) return false;
    if (!taskHasAllTags(task.tags, filters.tags)) return false;
    return true;
  }, [filters]);

  const filterTasks = useCallback((tasks) => {
    return tasks.filter((t) => matchesSearch(t) && matchesFilters(t));
  }, [matchesSearch, matchesFilters]);

  const hasActiveFilters = Boolean(
    searchQuery ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.section !== 'all' ||
    filters.overdue !== 'all' ||
    (Array.isArray(filters.tags) && filters.tags.length > 0)
  );

  const filteredSelectedDayTasks = useMemo(() => {
    return filterTasks(selectedDayTasks);
  }, [selectedDayTasks, filterTasks]);

  const filteredUpcomingTasks = useMemo(() => {
    return filterTasks(upcomingTasks);
  }, [upcomingTasks, filterTasks]);

  const filteredUpcomingByDate = useMemo(() => {
    const grouped = {};
    filteredUpcomingTasks.forEach((task) => {
      if (!grouped[task.date]) {
        grouped[task.date] = [];
      }
      grouped[task.date].push(task);
    });
    return grouped;
  }, [filteredUpcomingTasks]);

  const filteredSectionsForToday = useMemo(() => {
    if (!hasActiveFilters) return selectedDaySections;
    const taskIds = new Set(filteredSelectedDayTasks.map((t) => t.id));
    return selectedDaySections.filter((section) => {
      return filteredSelectedDayTasks.some((t) => t.sectionId === section.id);
    });
  }, [selectedDaySections, filteredSelectedDayTasks, hasActiveFilters]);

  const handleEmptyAddTask = () => {
    const sectionId = addSection('General', selectedDateKey, true);
    setFocusTaskInputSectionId(sectionId);
  };

  useEffect(() => {
    if (focusTaskInputSectionId !== null) {
      const timer = setTimeout(() => setFocusTaskInputSectionId(null), 500);
      return () => clearTimeout(timer);
    }
  }, [focusTaskInputSectionId]);

  useEffect(() => {
    if (window.electronAPI && typeof window.electronAPI.remindersSync === 'function') {
      window.electronAPI.remindersSync(allTasks);
    }
  }, [allTasks]);

  useEffect(() => {
    saveSettings({ alarmSoundPath });
    if (window.electronAPI && typeof window.electronAPI.syncAlarmSound === 'function') {
      window.electronAPI.syncAlarmSound(alarmSoundPath || '');
    }
  }, [alarmSoundPath]);

  const upcomingByDate = {};
  upcomingTasks.forEach((task) => {
    if (!upcomingByDate[task.date]) {
      upcomingByDate[task.date] = [];
    }
    upcomingByDate[task.date].push(task);
  });

  const getSectionForTask = (task) => {
    return allSections.find((s) => s.id === task.sectionId);
  };

  return (
    <div className="widget" id="drag-region">
      <Clock />
      <div className="divider"></div>

      <div className="task-area">
        <div className="view-tabs">
          <button
            className={`view-tab ${activeView === 'today' && isViewingToday ? 'active' : ''}`}
            onClick={() => { selectDate(new Date()); setActiveView('today'); }}
          >
            Today
            {overdueTasks.length > 0 && (
              <span className="view-tab-badge overdue">{overdueTasks.length}</span>
            )}
          </button>
          <button
            className={`view-tab ${activeView === 'upcoming' ? 'active' : ''}`}
            onClick={() => setActiveView('upcoming')}
          >
            Upcoming
            {upcomingTasks.length > 0 && (
              <span className="view-tab-badge">{upcomingTasks.length}</span>
            )}
          </button>
          <button
            className={`view-tab ${activeView === 'weekly' ? 'active' : ''}`}
            onClick={() => setActiveView('weekly')}
          >
            Weekly
          </button>
          <button
            className="test-alarm-btn"
            title="Test the alarm window and sound"
            onClick={() => {
              if (window.electronAPI) window.electronAPI.testAlarm();
            }}
          >
            Test Alarm
          </button>
          <div className="settings-wrap" ref={settingsWrapRef}>
            <button
              className={`settings-icon-btn ${settingsOpen ? 'active' : ''}`}
              title="Settings"
              onClick={() => setSettingsOpen((o) => !o)}
            >
              <Settings size={13} strokeWidth={2} />
            </button>
            <SettingsPanel
              open={settingsOpen}
              soundPath={alarmSoundPath}
              onSoundChange={setAlarmSoundPath}
              onClose={() => setSettingsOpen(false)}
              wrapRef={settingsWrapRef}
            />
          </div>
        </div>

        {activeView === 'today' && (
          <>
            {isViewingToday ? (
              <div className="daily-summary">
                <div className="daily-summary-date">
                  {formatDateLong(selectedDate)}
                </div>
                <div className="daily-summary-stats">
                  <span className="daily-stat">
                    <span className="daily-stat-num">{selectedTotalCount}</span> Tasks
                  </span>
                  <span className="daily-stat">
                    <span className="daily-stat-num">{selectedCompletedCount}</span> Completed
                  </span>
                  <span className="daily-stat">
                    <span className="daily-stat-num">{remainingToday}</span> Remaining
                  </span>
                  {overdueToday > 0 && (
                    <span className="daily-stat overdue">
                      <span className="daily-stat-num">{overdueToday}</span> Overdue
                    </span>
                  )}
                </div>
                <div className="daily-progress">
                  <div className="daily-progress-bar">
                    <div
                      className="daily-progress-fill"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <span className="daily-progress-text">{progressPercent}%</span>
                </div>
              </div>
            ) : (
              <div className="task-header">
                <span className="task-label">{dateLabel}</span>
                <span className="task-count">
                  &middot; {selectedCompletedCount}/{selectedTotalCount}
                </span>
              </div>
            )}

            <SearchFilter
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              filters={filters}
              onFilterChange={setFilters}
              sections={allSections}
              tags={availableTags}
              onClearAll={() => {
                setSearchQuery('');
                setFilters({ ...DEFAULT_FILTERS, tags: [] });
              }}
            />

            <div className="sections-container">
              {selectedDaySections.length === 0 ? (
                isViewingToday ? (
                  <div className="empty-state">
                    <span className="empty-state-text">No tasks for today</span>
                    <span className="empty-state-sub">Your day is clear ✨</span>
                    <button className="empty-add-task-btn" onClick={handleEmptyAddTask}>
                      <Plus size={13} strokeWidth={2} />
                      Add Task
                    </button>
                  </div>
                ) : (
                  <div className="empty-state">
                    <span>No sections for this day</span>
                  </div>
                )
              ) : hasActiveFilters && filteredSelectedDayTasks.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-state-text">No matching tasks</span>
                  <button className="empty-add-task-btn" onClick={() => {
                    setSearchQuery('');
                    setFilters({ ...DEFAULT_FILTERS, tags: [] });
                  }}>
                    Clear Filters
                  </button>
                </div>
              ) : (
                (hasActiveFilters ? filteredSectionsForToday : selectedDaySections).map((section) => (
                  <Section
                    key={section.id}
                    section={section}
                    tasks={hasActiveFilters
                      ? filteredSelectedDayTasks.filter((t) => t.sectionId === section.id)
                      : getTasksForSection(section.id)}
                    onToggle={toggleTask}
                    onDelete={deleteTask}
                    onEdit={editTask}
                    onMoveTask={moveTask}
                    onAddTask={addTask}
                    onEditSection={editSection}
                    onDeleteSection={deleteSection}
                    focusTaskInput={section.id === focusTaskInputSectionId}
                  />
                ))
              )}
            </div>

            <AddSection onAdd={addSection} dateKey={selectedDateKey} />
          </>
        )}

        {activeView === 'upcoming' && (
          <>
            <div className="upcoming-summary">
              <div className="upcoming-summary-title">UPCOMING</div>
              <div className="upcoming-summary-stats">
                <span className="upcoming-stat">
                  <span className="upcoming-stat-num">{upcomingTasks.length}</span> Upcoming
                </span>
                {tomorrowCount > 0 && (
                  <span className="upcoming-stat">
                    <span className="upcoming-stat-num">{tomorrowCount}</span> Tomorrow
                  </span>
                )}
                {laterCount > 0 && (
                  <span className="upcoming-stat">
                    <span className="upcoming-stat-num">{laterCount}</span> Later
                  </span>
                )}
              </div>
            </div>

            <SearchFilter
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              filters={filters}
              onFilterChange={setFilters}
              sections={allSections}
              tags={availableTags}
              onClearAll={() => {
                setSearchQuery('');
                setFilters({ ...DEFAULT_FILTERS, tags: [] });
              }}
            />

            <div className="sections-container">
              {upcomingTasks.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-state-text">No upcoming tasks</span>
                  <span className="empty-state-sub">You're all caught up ✨</span>
                </div>
              ) : hasActiveFilters && filteredUpcomingTasks.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-state-text">No matching tasks</span>
                  <button className="empty-add-task-btn" onClick={() => {
                    setSearchQuery('');
                    setFilters({ ...DEFAULT_FILTERS, tags: [] });
                  }}>
                    Clear Filters
                  </button>
                </div>
              ) : (
                Object.entries(hasActiveFilters ? filteredUpcomingByDate : upcomingByDate).map(([dateKey, tasks]) => (
                  <div key={dateKey} className="upcoming-date-group">
                    <div className="upcoming-date-header">
                      <span className="upcoming-date-label">{formatUpcomingDate(dateKey)}</span>
                      <span className="upcoming-date-count">{tasks.length} tasks</span>
                    </div>
                    {tasks.map((task) => (
                      <div
                        key={task.id}
                        className={`upcoming-task ${isTaskOverdue(task) ? 'overdue' : ''}`}
                      >
                        <span className="upcoming-task-title">{task.title}</span>
                        {task.tags && task.tags.length > 0 && (
                          <span className="task-tags">
                            {task.tags.map((tag) => (
                              <span key={tag} className="task-tag" title={`Tag: ${tag}`}>
                                {tag}
                              </span>
                            ))}
                          </span>
                        )}
                        {task.recurrence && task.recurrence.type !== 'none' && (
                          <span className={`upcoming-task-recurrence recurrence-${task.recurrence.type}`} title={`Repeats: ${task.recurrence.type}`}>
                            <Repeat size={9} strokeWidth={2} />
                          </span>
                        )}
                        {task.priority && task.priority !== 'none' && (
                          <span className={`upcoming-task-priority priority-${task.priority}`} title={`Priority: ${task.priority}`}>
                            <Flag size={9} strokeWidth={2} />
                          </span>
                        )}
                        {task.time && (
                          <span className="upcoming-task-time">{formatTimeDisplay(task.time)}</span>
                        )}
                        {getSectionForTask(task) && (
                          <span className="upcoming-task-section">
                            {getSectionForTask(task).title}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {activeView === 'weekly' && (
          <div className="sections-container">
            <WeeklyPlanner
              weekDays={weekDays}
              weekStats={weekStats}
              selectedDateKey={selectedDateKey}
              weekCompletedTotal={weekCompletedTotal}
              weekTaskTotal={weekTaskTotal}
              weekOverdueTotal={weekOverdueTotal}
              weekRemainingTotal={weekRemainingTotal}
              isCurrentWeek={isCurrentWeek}
              getTasksForDate={getTasksForDate}
              onToggle={toggleTask}
              onDelete={deleteTask}
              onEdit={editTask}
              onSelectDate={(date) => {
                selectDate(date);
                setActiveView('today');
              }}
              onPrevWeek={goToPreviousWeek}
              onNextWeek={goToNextWeek}
              onThisWeek={goToCurrentWeek}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
