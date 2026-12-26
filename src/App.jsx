import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Plus, Flag, Repeat, Settings, Sun, Moon, Minimize2 } from 'lucide-react';
import Clock from './components/Clock';
import Section from './components/Section';
import AddSection from './components/AddSection';
import WeeklyPlanner from './components/WeeklyPlanner';
import SearchFilter from './components/SearchFilter';
import SettingsPanel from './components/SettingsPanel';
import TaskItem from './components/TaskItem';
import Notes from './components/Notes';
import DayInsights from './components/DayInsights';
import useTasks from './hooks/useTasks';
import { isToday, getTodayKey, formatArabicDate, isTomorrow, formatUpcomingDate } from './utils/dateUtils';
import { isTaskOverdue } from './utils/reminderManager';
import { formatTimeDisplay } from './utils/timeUtils';
import { collectTags, taskHasAllTags } from './utils/tagUtils';
import { loadSettings, saveSettings } from './utils/settingsStorage';
import { loadNotes } from './utils/notesStorage';
import { PRIORITY_LABELS, RECURRENCE_LABELS } from './utils/labels';
import { buildDayInsights } from './utils/dayInsights';

const DEFAULT_FILTERS = {
  status: 'all',
  priority: 'all',
  section: 'all',
  overdue: 'all',
  tags: [],
};

function App() {
  const [shellMode, setShellMode] = useState('collapsed');
  const [activeTab, setActiveTab] = useState('today');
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
  const [theme, setTheme] = useState(() => (loadSettings().theme === 'light' ? 'light' : 'dark'));
  const [wakeUpTime, setWakeUpTime] = useState(() => loadSettings().wakeUpTime);
  const [taskMinutes, setTaskMinutes] = useState(() => loadSettings().taskMinutes);
  const [notes, setNotes] = useState(() => loadNotes());
  const settingsWrapRef = useRef(null);
  const shellRef = useRef(null);
  const lastSentHeight = useRef(0);
  const tileDragRef = useRef(null);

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
    sectionLocks,
    taskLocks,
    dateLocks,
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
    toggleSectionSequential,
    goToPreviousWeek,
    goToNextWeek,
    goToCurrentWeek,
    selectDate,
  } = useTasks();

  const isViewingToday = isToday(selectedDateKey);
  const dateLabel = formatArabicDate(selectedDate);

  const tomorrowCount = upcomingTasks.filter((t) => isTomorrow(t.date)).length;
  const laterCount = upcomingTasks.length - tomorrowCount;

  const availableTags = useMemo(() => collectTags(allTasks), [allTasks]);

  // --- Collapsed tile data (always the real today, regardless of selected date) ---
  const tileTasks = isViewingToday ? selectedDayTasks : getTasksForDate(getTodayKey());
  const tileTotal = tileTasks.length;
  const tileDone = tileTasks.filter((t) => t.completed).length;
  const tilePercent = tileTotal > 0 ? Math.round((tileDone / tileTotal) * 100) : 0;
  const nextTask = useMemo(() => {
    const open = tileTasks.filter((t) => !t.completed);
    if (open.length === 0) return null;
    const timed = open.filter((t) => t.time).sort((a, b) => a.time.localeCompare(b.time));
    return timed[0] || open[0];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tileTasks]);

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
    return selectedDaySections.filter((section) => {
      return filteredSelectedDayTasks.some((t) => t.sectionId === section.id);
    });
  }, [selectedDaySections, filteredSelectedDayTasks, hasActiveFilters]);

  const handleEmptyAddTask = () => {
    const sectionId = addSection('عام', selectedDateKey, true);
    setFocusTaskInputSectionId(sectionId);
  };

  useEffect(() => {
    if (focusTaskInputSectionId !== null) {
      const timer = setTimeout(() => setFocusTaskInputSectionId(null), 500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [focusTaskInputSectionId]);

  useEffect(() => {
    if (window.electronAPI && typeof window.electronAPI.remindersSync === 'function') {
      window.electronAPI.remindersSync(allTasks);
    }
  }, [allTasks]);

  useEffect(() => {
    saveSettings({ wakeUpTime, taskMinutes });
  }, [wakeUpTime, taskMinutes]);

  // Auto-collapse: the main process tells us when the panel lost focus
  // (it skips native dialogs and the alarm window).
  useEffect(() => {
    const api = window.electronAPI;
    if (!api || typeof api.onAutoCollapse !== 'function') return undefined;
    const off = api.onAutoCollapse(() => {
      setShellMode('collapsed');
      setSettingsOpen(false);
    });
    return () => {
      if (typeof off === 'function') off();
    };
  }, []);

  // Fallback trigger: a frameless window that never took focus never emits
  // 'blur', so also poll document.hasFocus(). One miss is enough (~300ms); the
  // native-dialog and alarm guards live in the main process.
  useEffect(() => {
    if (shellMode !== 'expanded') return undefined;
    const api = window.electronAPI;
    const startedAt = Date.now();
    let misses = 0;
    let sawFocus = false;
    const id = window.setInterval(() => {
      if (typeof document.hasFocus === 'function' && document.hasFocus()) {
        sawFocus = true;
        misses = 0;
        return;
      }
      if (!sawFocus) {
        // Give the window a moment to take focus after expanding. If it never
        // reports focus, this document can't be trusted to report it either.
        if (Date.now() - startedAt < 3000) return;
        window.clearInterval(id);
        console.log('[renderer] no focus reported after expanding; relying on the blur event');
        return;
      }
      misses += 1;
      if (misses < 1) return;
      misses = 0;
      if (api && typeof api.requestCollapse === 'function') {
        api.requestCollapse('focus poll');
      } else {
        setShellMode('collapsed');
        setSettingsOpen(false);
      }
    }, 300);
    return () => window.clearInterval(id);
  }, [shellMode]);

  useEffect(() => {
    saveSettings({ alarmSoundPath });
    if (window.electronAPI && typeof window.electronAPI.syncAlarmSound === 'function') {
      window.electronAPI.syncAlarmSound(alarmSoundPath || '');
    }
  }, [alarmSoundPath]);

  // Theme: apply the class + persist the choice (saved before first paint by index.html).
  useEffect(() => {
    document.documentElement.className = theme;
    saveSettings({ theme });
  }, [theme]);

  // Shell sizing: collapsed is a fixed 236x236 tile; expanded follows content height.
  useEffect(() => {
    const api = window.electronAPI;
    if (!api || typeof api.shellResize !== 'function') return undefined;
    if (shellMode !== 'expanded') {
      lastSentHeight.current = 0;
      api.shellResize(false, 0);
      return undefined;
    }
    const el = shellRef.current;
    if (!el) return undefined;
    // Measure the .panel card, not .shell: .shell's min-height:100vh pins it to
    // the window, so it can't report shrinkage after switching to a shorter tab
    // (the window kept the tall tab's height and left a transparent gap).
    const panel = el.querySelector('.panel');
    const target = panel || el;
    const send = () => {
      const h = Math.ceil(target.getBoundingClientRect().height);
      if (!h || h === lastSentHeight.current) return;
      lastSentHeight.current = h;
      api.shellResize(true, h);
    };
    send();
    const ro = new ResizeObserver(send);
    ro.observe(target);
    return () => ro.disconnect();
  }, [shellMode]);

  // Collapsed tile: click expands, drag (with a small threshold) moves the window.
  const handleTileMouseDown = (e) => {
    if (e.button !== 0) return;
    tileDragRef.current = { x: e.screenX, y: e.screenY, moved: false };
  };

  const handleTileMouseMove = (e) => {
    const d = tileDragRef.current;
    if (!d) return;
    const dx = e.screenX - d.x;
    const dy = e.screenY - d.y;
    if (!d.moved && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
    d.moved = true;
    d.x = e.screenX;
    d.y = e.screenY;
    if (window.electronAPI && typeof window.electronAPI.shellMoveBy === 'function') {
      window.electronAPI.shellMoveBy(dx, dy);
    }
  };

  const handleTileMouseUp = () => {
    const d = tileDragRef.current;
    tileDragRef.current = null;
    if (d && !d.moved) setShellMode('expanded');
  };

  const handleTileMouseLeave = () => {
    tileDragRef.current = null;
  };

  const selectTab = (tab) => {
    if (tab === 'today') selectDate(new Date());
    setActiveTab(tab);
  };

  const toggleTheme = () => {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
  };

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

  const tabTitle =
    activeTab === 'today'
      ? (isViewingToday ? 'النهاردة' : dateLabel)
      : activeTab === 'week'
        ? 'الأسبوع'
        : activeTab === 'overdue'
          ? 'متأخر'
          : 'ملاحظات';

  const tabCount =
    activeTab === 'today'
      ? `${selectedCompletedCount} من ${selectedTotalCount}`
      : activeTab === 'week'
        ? `${weekCompletedTotal} من ${weekTaskTotal}`
        : activeTab === 'overdue'
          ? `${overdueTasks.length}`
          : `${notes.length}`;

  const clearFilters = () => {
    setSearchQuery('');
    setFilters({ ...DEFAULT_FILTERS, tags: [] });
  };

  return (
    <div className="shell" ref={shellRef}>
      {shellMode === 'collapsed' ? (
        <div
          className="tile"
          role="button"
          tabIndex={0}
          title="افتح اللوحة"
          onMouseDown={handleTileMouseDown}
          onMouseMove={handleTileMouseMove}
          onMouseUp={handleTileMouseUp}
          onMouseLeave={handleTileMouseLeave}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setShellMode('expanded');
            }
          }}
        >
          <div className="tile-head">
            <Clock />
          </div>
          <div className="tile-progress">
            <div className="tile-count">
              النهاردة {tileDone} من {tileTotal}
            </div>
            <div className="bar">
              <i style={{ width: `${tilePercent}%` }} />
            </div>
          </div>
          <div className="tile-next">
            <span>الجاية</span>
            {nextTask
              ? nextTask.title
              : tileTotal > 0
                ? 'كل حاجة خلصت ✨'
                : 'مفيش مهام النهاردة'}
          </div>
        </div>
      ) : (
        <div className="panel">
          <header className="panel-top">
            <div className="panel-heading">
              <div className="panel-t">{tabTitle}</div>
              <div className="panel-d">{tabCount}</div>
            </div>
            <div className="panel-controls">
              <button
                type="button"
                className="panel-icon-btn"
                title="طوي اللوحة"
                onClick={() => setShellMode('collapsed')}
              >
                <Minimize2 size={13} strokeWidth={2} />
              </button>
              <button
                type="button"
                className="panel-icon-btn theme-toggle"
                title={theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الغامق'}
                onClick={toggleTheme}
              >
                {theme === 'dark' ? <Sun size={13} strokeWidth={2} /> : <Moon size={13} strokeWidth={2} />}
              </button>
              <div className="settings-wrap" ref={settingsWrapRef}>
                <button
                  type="button"
                  className={`settings-icon-btn ${settingsOpen ? 'active' : ''}`}
                  title="الإعدادات"
                  onClick={() => setSettingsOpen((o) => !o)}
                >
                  <Settings size={13} strokeWidth={2} />
                </button>
                <SettingsPanel
                  open={settingsOpen}
                  soundPath={alarmSoundPath}
                  onSoundChange={setAlarmSoundPath}
                  wakeUpTime={wakeUpTime}
                  onWakeUpTimeChange={setWakeUpTime}
                  taskMinutes={taskMinutes}
                  onTaskMinutesChange={setTaskMinutes}
                  onTestAlarm={() => {
                    if (window.electronAPI) window.electronAPI.testAlarm();
                  }}
                  onClose={() => setSettingsOpen(false)}
                  wrapRef={settingsWrapRef}
                />
              </div>
            </div>
          </header>

          <nav className="tabs">
            <button
              type="button"
              className={`tab ${activeTab === 'today' ? 'on' : ''}`}
              onClick={() => selectTab('today')}
            >
              النهاردة
            </button>
            <button
              type="button"
              className={`tab ${activeTab === 'week' ? 'on' : ''}`}
              onClick={() => setActiveTab('week')}
            >
              الأسبوع
            </button>
            <button
              type="button"
              className={`tab ${activeTab === 'overdue' ? 'on' : ''}`}
              onClick={() => setActiveTab('overdue')}
            >
              متأخر{overdueTasks.length > 0 ? ` ${overdueTasks.length}` : ''}
            </button>
            <button
              type="button"
              className={`tab ${activeTab === 'notes' ? 'on' : ''}`}
              onClick={() => setActiveTab('notes')}
            >
              ملاحظات
            </button>
          </nav>

          <div className="panel-body">
            {activeTab === 'today' && (
              <>
                <SearchFilter
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  filters={filters}
                  onFilterChange={setFilters}
                  sections={allSections}
                  tags={availableTags}
                  onClearAll={clearFilters}
                />

                <div className="sections-container">
                  {selectedDaySections.length === 0 ? (
                    isViewingToday ? (
                      <div className="empty-state">
                        <span className="empty-state-text">مفيش مهام النهاردة</span>
                        <span className="empty-state-sub">يومك فاضي ✨</span>
                        <button className="empty-add-task-btn" onClick={handleEmptyAddTask}>
                          <Plus size={13} strokeWidth={2} />
                          أضف مهمة
                        </button>
                      </div>
                    ) : (
                      <div className="empty-state">
                        <span>مفيش أقسام في اليوم ده</span>
                      </div>
                    )
                  ) : hasActiveFilters && filteredSelectedDayTasks.length === 0 ? (
                    <div className="empty-state">
                      <span className="empty-state-text">مفيش مهام مطابقة</span>
                      <button className="empty-add-task-btn" onClick={clearFilters}>
                        امسح الفلاتر
                      </button>
                    </div>
                  ) : (
                    (hasActiveFilters ? filteredSectionsForToday : selectedDaySections).map((section) => (
                      <Section
                        key={section.id}
                        section={section}
                        tasks={
                          hasActiveFilters
                            ? filteredSelectedDayTasks.filter((t) => t.sectionId === section.id)
                            : getTasksForSection(section.id)
                        }
                        onToggle={toggleTask}
                        onDelete={deleteTask}
                        onEdit={editTask}
                        onMoveTask={moveTask}
                        onAddTask={addTask}
                        onEditSection={editSection}
                        onDeleteSection={deleteSection}
                        onToggleSequential={toggleSectionSequential}
                        focusTaskInput={section.id === focusTaskInputSectionId}
                        lock={sectionLocks[section.id]}
                      />
                    ))
                  )}
                </div>

                <AddSection onAdd={addSection} dateKey={selectedDateKey} />

                {isViewingToday && (
                  <DayInsights
                    insights={buildDayInsights({
                      now: new Date(),
                      wakeUpTime,
                      taskMinutes,
                      todayTasks: tileTasks,
                      allTasks,
                    })}
                  />
                )}
              </>
            )}

            {activeTab === 'week' && (
              <>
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
                    setActiveTab('today');
                  }}
                  onPrevWeek={goToPreviousWeek}
                  onNextWeek={goToNextWeek}
                  onThisWeek={goToCurrentWeek}
                  taskLocks={taskLocks}
                  dateLocks={dateLocks}
                />

                <div className="after-block">
                  <div className="after-head">
                    <h4 className="after-title">بعد كده</h4>
                    <div className="upcoming-summary">
                      <div className="upcoming-summary-stats">
                        <span className="upcoming-stat">
                          <span className="upcoming-stat-num">{upcomingTasks.length}</span> جاي
                        </span>
                        {tomorrowCount > 0 && (
                          <span className="upcoming-stat">
                            <span className="upcoming-stat-num">{tomorrowCount}</span> بكرة
                          </span>
                        )}
                        {laterCount > 0 && (
                          <span className="upcoming-stat">
                            <span className="upcoming-stat-num">{laterCount}</span> بعد كده
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <SearchFilter
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    filters={filters}
                    onFilterChange={setFilters}
                    sections={allSections}
                    tags={availableTags}
                    onClearAll={clearFilters}
                  />

                  <div className="sections-container">
                    {upcomingTasks.length === 0 ? (
                      <div className="empty-state">
                        <span className="empty-state-text">مفيش مهام جاية</span>
                        <span className="empty-state-sub">كله متظبط ✨</span>
                      </div>
                    ) : hasActiveFilters && filteredUpcomingTasks.length === 0 ? (
                      <div className="empty-state">
                        <span className="empty-state-text">مفيش مهام مطابقة</span>
                        <button className="empty-add-task-btn" onClick={clearFilters}>
                          امسح الفلاتر
                        </button>
                      </div>
                    ) : (
                      Object.entries(hasActiveFilters ? filteredUpcomingByDate : upcomingByDate).map(
                        ([dateKey, tasks]) => (
                          <div key={dateKey} className="upcoming-date-group">
                            <div className="upcoming-date-header">
                              <span className="upcoming-date-label">{formatUpcomingDate(dateKey)}</span>
                              <span className="upcoming-date-count">{tasks.length} مهام</span>
                            </div>
                            {tasks.map((task) => (
                              <div
                                key={task.isVirtualOccurrence ? `${task.baseTaskId}_${task.date}` : task.id}
                                className={`upcoming-task ${isTaskOverdue(task) ? 'overdue' : ''}`}
                              >
                                <span className="upcoming-task-title">{task.title}</span>
                                {task.tags && task.tags.length > 0 && (
                                  <span className="task-tags">
                                    {task.tags.map((tag) => (
                                      <span key={tag} className="task-tag" title={`تاج: ${tag}`}>
                                        {tag}
                                      </span>
                                    ))}
                                  </span>
                                )}
                                {task.recurrence && task.recurrence.type !== 'none' && (
                                  <span
                                    className={`upcoming-task-recurrence recurrence-${task.recurrence.type}`}
                                    title={`التكرار: ${RECURRENCE_LABELS[task.recurrence.type] || task.recurrence.type}`}
                                  >
                                    <Repeat size={9} strokeWidth={2} />
                                  </span>
                                )}
                                {task.priority && task.priority !== 'none' && (
                                  <span
                                    className={`upcoming-task-priority priority-${task.priority}`}
                                    title={`الأولوية: ${PRIORITY_LABELS[task.priority] || task.priority}`}
                                  >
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
                        )
                      )
                    )}
                  </div>
                </div>
              </>
            )}

            {activeTab === 'overdue' && (
              <div className="sections-container">
                {overdueTasks.length === 0 ? (
                  <div className="empty-state">
                    <span className="empty-state-text">مفيش مهام متأخرة</span>
                    <span className="empty-state-sub">كل حاجة في وقتها ✨</span>
                  </div>
                ) : (
                  <div className="overdue-list">
                    {overdueTasks.map((task) => (
                      <TaskItem
                        key={task.isVirtualOccurrence ? `${task.baseTaskId}_${task.date}` : task.id}
                        task={task}
                        onToggle={toggleTask}
                        onDelete={deleteTask}
                        onEdit={editTask}
                        onMoveUp={() => {}}
                        onMoveDown={() => {}}
                        isFirst
                        isLast
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'notes' && <Notes notes={notes} onChange={setNotes} />}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
