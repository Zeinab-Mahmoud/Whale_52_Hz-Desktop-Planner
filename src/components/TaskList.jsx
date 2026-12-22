import TaskItem from './TaskItem';
import { isToday } from '../utils/dateUtils';

function TaskList({ tasks, completedCount, totalCount, selectedDateKey, onToggle, onDelete, onEdit, onMove }) {
  const handleMoveUp = (id) => onMove(id, 'up', selectedDateKey);
  const handleMoveDown = (id) => onMove(id, 'down', selectedDateKey);

  const isViewingToday = isToday(selectedDateKey);
  const label = isViewingToday ? 'TODAY' : selectedDateKey;
  const emptyText = isViewingToday ? 'No tasks for today' : 'No tasks for this day';

  return (
    <div className="task-list">
      <div className="task-header">
        <span className="task-label">{label}</span>
        <span className="task-count">&middot; {completedCount}/{totalCount}</span>
      </div>
      <div className="task-items">
        {tasks.length === 0 ? (
          <div className="empty-state">
            <span>{emptyText}</span>
          </div>
        ) : (
          tasks.map((task, index) => (
            <TaskItem
              key={task.id}
              task={task}
              onToggle={onToggle}
              onDelete={onDelete}
              onEdit={onEdit}
              onMoveUp={handleMoveUp}
              onMoveDown={handleMoveDown}
              isFirst={index === 0}
              isLast={index === tasks.length - 1}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default TaskList;
