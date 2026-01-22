import { useState, useEffect, useCallback } from 'react';
import type { Task, TimeBlock, Category, RescheduledTask, DayOfWeek } from './types';
import { DAY_NAMES, FULL_DAY_NAMES } from './types';
import * as api from './services/api';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

function App() {
  const [userId, setUserId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [timeBlocks, setTimeBlocks] = useState<TimeBlock[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'tasks' | 'today'>('today');
  const [rescheduledTasks, setRescheduledTasks] = useState<RescheduledTask[]>([]);

  // Modals
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showTimeBlockModal, setShowTimeBlockModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingTimeBlock, setEditingTimeBlock] = useState<TimeBlock | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  // Initialize user
  useEffect(() => {
    const init = async () => {
      let id = localStorage.getItem('smarttodo_user_id');
      if (id) {
        const { exists } = await api.checkUserExists(id);
        if (!exists) {
          const result = await api.createOrGetUser(id);
          id = result.id;
        }
      } else {
        const result = await api.createOrGetUser();
        id = result.id;
      }
      localStorage.setItem('smarttodo_user_id', id);
      setUserId(id);
    };
    init();
  }, []);

  // Load data when user is set
  const loadData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const [tasksData, blocksData, categoriesData] = await Promise.all([
        api.getTasks(userId),
        api.getTimeBlocks(userId),
        api.getCategories(userId),
      ]);
      setTasks(tasksData);
      setTimeBlocks(blocksData);
      setCategories(categoriesData);

      // Auto-reschedule missed tasks
      const result = await api.rescheduleMissedTasks(userId);
      if (result.count > 0) {
        setRescheduledTasks(result.rescheduled);
        // Reload tasks after rescheduling
        const updatedTasks = await api.getTasks(userId);
        setTasks(updatedTasks);
      }
    } catch (err) {
      console.error('Failed to load data:', err);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Task handlers
  const handleSaveTask = async (data: Partial<Task>) => {
    if (!userId) return;
    if (editingTask) {
      await api.updateTask(userId, editingTask.id, data);
    } else {
      await api.createTask(userId, data);
    }
    setShowTaskModal(false);
    setEditingTask(null);
    loadData();
  };

  const handleDeleteTask = async (id: number) => {
    if (!userId) return;
    await api.deleteTask(userId, id);
    loadData();
  };

  const handleToggleTask = async (task: Task) => {
    if (!userId) return;
    await api.updateTask(userId, task.id, {
      completed_at: task.completed_at ? null : new Date().toISOString(),
    });
    loadData();
  };

  // TimeBlock handlers
  const handleSaveTimeBlock = async (data: Omit<TimeBlock, 'id' | 'user_id' | 'created_at'>) => {
    if (!userId) return;
    if (editingTimeBlock) {
      await api.updateTimeBlock(userId, editingTimeBlock.id, data);
    } else {
      await api.createTimeBlock(userId, data);
    }
    setShowTimeBlockModal(false);
    setEditingTimeBlock(null);
    loadData();
  };

  const handleDeleteTimeBlock = async (id: number) => {
    if (!userId) return;
    await api.deleteTimeBlock(userId, id);
    loadData();
  };

  // Category handlers
  const handleSaveCategory = async (data: Omit<Category, 'id' | 'user_id' | 'created_at'>) => {
    if (!userId) return;
    if (editingCategory) {
      await api.updateCategory(userId, editingCategory.id, data);
    } else {
      await api.createCategory(userId, data);
    }
    setShowCategoryModal(false);
    setEditingCategory(null);
    loadData();
  };

  const handleDeleteCategory = async (id: number) => {
    if (!userId) return;
    await api.deleteCategory(userId, id);
    loadData();
  };

  // Sync
  const handleSync = async (code: string) => {
    const { exists } = await api.checkUserExists(code);
    if (exists) {
      localStorage.setItem('smarttodo_user_id', code);
      setUserId(code);
      setShowSyncModal(false);
    } else {
      alert('User code not found');
    }
  };

  const copyUserCode = () => {
    if (userId) {
      navigator.clipboard.writeText(userId);
    }
  };

  // Filter tasks
  const todayTasks = tasks.filter(t => {
    if (!t.scheduled_at) return false;
    const taskDate = new Date(t.scheduled_at).toDateString();
    return taskDate === new Date().toDateString();
  });

  const unscheduledTasks = tasks.filter(t => !t.scheduled_at && !t.completed_at);

  if (loading && !userId) {
    return (
      <div className="app" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="app">
      {/* Mobile overlay */}
      <div className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`} onClick={() => setSidebarOpen(false)} />

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <h1>Smart Todo</h1>
          <div className="user-code">
            <span>Your code:</span>
            <code>{userId}</code>
            <button onClick={copyUserCode}>Copy</button>
            <button onClick={() => setShowSyncModal(true)}>Sync</button>
          </div>
        </div>

        <div className="sidebar-content">
          {/* Tabs */}
          <div className="tabs">
            <button className={`tab ${activeTab === 'today' ? 'active' : ''}`} onClick={() => setActiveTab('today')}>
              Today
            </button>
            <button className={`tab ${activeTab === 'tasks' ? 'active' : ''}`} onClick={() => setActiveTab('tasks')}>
              All Tasks
            </button>
          </div>

          {/* Task List */}
          <div className="sidebar-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h2>{activeTab === 'today' ? 'Today\'s Tasks' : 'Unscheduled Tasks'}</h2>
              <button className="btn btn-primary btn-small" onClick={() => { setEditingTask(null); setShowTaskModal(true); }}>
                + Add
              </button>
            </div>
            <TaskList
              tasks={activeTab === 'today' ? todayTasks : unscheduledTasks}
              categories={categories}
              onToggle={handleToggleTask}
              onEdit={(task) => { setEditingTask(task); setShowTaskModal(true); }}
            />
          </div>

          {/* Time Blocks */}
          <div className="sidebar-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h2>Time Blocks</h2>
              <button className="btn btn-secondary btn-small" onClick={() => { setEditingTimeBlock(null); setShowTimeBlockModal(true); }}>
                + Add
              </button>
            </div>
            <TimeBlockList
              blocks={timeBlocks}
              onEdit={(block) => { setEditingTimeBlock(block); setShowTimeBlockModal(true); }}
            />
          </div>

          {/* Categories */}
          <div className="sidebar-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h2>Categories</h2>
              <button className="btn btn-secondary btn-small" onClick={() => { setEditingCategory(null); setShowCategoryModal(true); }}>
                + Add
              </button>
            </div>
            <CategoryList
              categories={categories}
              timeBlocks={timeBlocks}
              onEdit={(cat) => { setEditingCategory(cat); setShowCategoryModal(true); }}
            />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <div className="main-header">
          <h2>Weekly Schedule</h2>
          <div className="header-actions">
            <button className="btn btn-primary" onClick={() => { setEditingTask(null); setShowTaskModal(true); }}>
              + New Task
            </button>
          </div>
        </div>

        <div className="calendar-container">
          <WeeklyCalendar
            tasks={tasks}
            timeBlocks={timeBlocks}
            categories={categories}
            onTaskClick={(task) => { setEditingTask(task); setShowTaskModal(true); }}
          />
        </div>
      </main>

      {/* Mobile toggle */}
      <button className="mobile-toggle btn btn-primary" onClick={() => setSidebarOpen(true)}>
        ☰
      </button>

      {/* FAB for mobile */}
      <button className="add-task-fab" onClick={() => { setEditingTask(null); setShowTaskModal(true); }}>
        +
      </button>

      {/* Rescheduled notification */}
      {rescheduledTasks.length > 0 && (
        <div className="toast-container">
          <div className="toast">
            <div className="toast-title">Tasks Rescheduled</div>
            <div className="toast-message">
              {rescheduledTasks.length} missed task(s) were automatically rescheduled to their next available time slot.
            </div>
            <button className="btn btn-small btn-secondary" style={{ marginTop: '0.5rem' }} onClick={() => setRescheduledTasks([])}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      {showTaskModal && (
        <TaskModal
          task={editingTask}
          categories={categories}
          timeBlocks={timeBlocks}
          onSave={handleSaveTask}
          onDelete={editingTask ? () => handleDeleteTask(editingTask.id) : undefined}
          onClose={() => { setShowTaskModal(false); setEditingTask(null); }}
        />
      )}

      {showTimeBlockModal && (
        <TimeBlockModal
          block={editingTimeBlock}
          onSave={handleSaveTimeBlock}
          onDelete={editingTimeBlock ? () => handleDeleteTimeBlock(editingTimeBlock.id) : undefined}
          onClose={() => { setShowTimeBlockModal(false); setEditingTimeBlock(null); }}
        />
      )}

      {showCategoryModal && (
        <CategoryModal
          category={editingCategory}
          timeBlocks={timeBlocks}
          onSave={handleSaveCategory}
          onDelete={editingCategory ? () => handleDeleteCategory(editingCategory.id) : undefined}
          onClose={() => { setShowCategoryModal(false); setEditingCategory(null); }}
        />
      )}

      {showSyncModal && (
        <SyncModal
          onSync={handleSync}
          onClose={() => setShowSyncModal(false)}
        />
      )}
    </div>
  );
}

// Task List Component
function TaskList({ tasks, categories, onToggle, onEdit }: {
  tasks: Task[];
  categories: Category[];
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
}) {
  if (tasks.length === 0) {
    return <div className="empty-state"><p>No tasks</p></div>;
  }

  return (
    <div className="task-list">
      {tasks.map(task => {
        const category = categories.find(c => c.id === task.category_id);
        return (
          <div key={task.id} className={`task-item ${task.completed_at ? 'completed' : ''}`} onClick={() => onEdit(task)}>
            <div
              className={`task-checkbox ${task.completed_at ? 'checked' : ''}`}
              onClick={(e) => { e.stopPropagation(); onToggle(task); }}
            />
            <div className="task-content">
              <div className="task-title">{task.title}</div>
              <div className="task-meta">
                {category && (
                  <span className="task-tag" style={{ background: category.color + '30', color: category.color }}>
                    {category.name}
                  </span>
                )}
                {task.scheduled_at && (
                  <span>{new Date(task.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                )}
                <span className={`priority-${task.priority === 3 ? 'high' : task.priority === 2 ? 'medium' : 'low'}`}>
                  {task.priority === 3 ? '!!!' : task.priority === 2 ? '!!' : '!'}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// TimeBlock List Component
function TimeBlockList({ blocks, onEdit }: {
  blocks: TimeBlock[];
  onEdit: (block: TimeBlock) => void;
}) {
  if (blocks.length === 0) {
    return <div className="empty-state"><p>No time blocks defined</p></div>;
  }

  return (
    <div className="time-block-list">
      {blocks.map(block => (
        <div key={block.id} className="time-block-item" onClick={() => onEdit(block)}>
          <div className="time-block-color" style={{ background: block.color }} />
          <div className="time-block-info">
            <div className="time-block-name">{block.name}</div>
            <div className="time-block-schedule">
              {block.days_of_week.map(d => DAY_NAMES[d as DayOfWeek]).join(', ')} · {block.start_time} - {block.end_time}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// Category List Component
function CategoryList({ categories, timeBlocks, onEdit }: {
  categories: Category[];
  timeBlocks: TimeBlock[];
  onEdit: (cat: Category) => void;
}) {
  if (categories.length === 0) {
    return <div className="empty-state"><p>No categories</p></div>;
  }

  return (
    <div className="category-list">
      {categories.map(cat => {
        const linkedBlocks = timeBlocks.filter(b => cat.time_block_ids.includes(b.id));
        return (
          <div key={cat.id} className="category-item" onClick={() => onEdit(cat)}>
            <div className="category-color" style={{ background: cat.color }} />
            <div>
              <div style={{ fontWeight: 500 }}>{cat.name}</div>
              {linkedBlocks.length > 0 && (
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  {linkedBlocks.map(b => b.name).join(', ')}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Weekly Calendar Component
function WeeklyCalendar({ tasks, timeBlocks, categories, onTaskClick }: {
  tasks: Task[];
  timeBlocks: TimeBlock[];
  categories: Category[];
  onTaskClick: (task: Task) => void;
}) {
  const hours = Array.from({ length: 16 }, (_, i) => i + 6); // 6am to 9pm
  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay() + 1); // Monday

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(startOfWeek);
    date.setDate(startOfWeek.getDate() + i);
    return date;
  });

  const getBlocksForCell = (dayOfWeek: number, hour: number) => {
    return timeBlocks.filter(block => {
      if (!block.days_of_week.includes(dayOfWeek)) return false;
      const [startH] = block.start_time.split(':').map(Number);
      const [endH] = block.end_time.split(':').map(Number);
      return hour >= startH && hour < endH;
    });
  };

  const getTasksForCell = (date: Date, hour: number) => {
    return tasks.filter(task => {
      if (!task.scheduled_at) return false;
      const taskDate = new Date(task.scheduled_at);
      return (
        taskDate.toDateString() === date.toDateString() &&
        taskDate.getHours() === hour
      );
    });
  };

  return (
    <div className="weekly-calendar">
      {/* Header row */}
      <div className="calendar-header"></div>
      {weekDays.map((date, i) => {
        const isToday = date.toDateString() === today.toDateString();
        return (
          <div key={i} className={`calendar-header ${isToday ? 'today' : ''}`}>
            {FULL_DAY_NAMES[(i + 1) as DayOfWeek]}
            <small>{date.getDate()}</small>
          </div>
        );
      })}

      {/* Hour rows */}
      {hours.map(hour => (
        <>
          <div key={`time-${hour}`} className="time-label">
            {hour.toString().padStart(2, '0')}:00
          </div>
          {weekDays.map((date, dayIndex) => {
            const dayOfWeek = dayIndex + 1; // 1-7
            const cellBlocks = getBlocksForCell(dayOfWeek, hour);
            const cellTasks = getTasksForCell(date, hour);

            return (
              <div
                key={`${hour}-${dayIndex}`}
                className={`calendar-cell ${cellBlocks.length > 0 ? 'has-block' : ''}`}
                style={cellBlocks.length > 0 ? { background: cellBlocks[0].color + '20' } : undefined}
              >
                {cellTasks.map(task => {
                  const category = categories.find(c => c.id === task.category_id);
                  return (
                    <div
                      key={task.id}
                      className={`calendar-task ${task.completed_at ? 'completed' : ''}`}
                      style={{ background: category?.color || 'var(--accent)' }}
                      onClick={() => onTaskClick(task)}
                    >
                      {task.title}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </>
      ))}
    </div>
  );
}

// Task Modal
function findNextAvailableSlot(
  timeBlocks: TimeBlock[],
  categories: Category[],
  categoryId: number | '',
  durationMinutes: number
): Date | null {
  const now = new Date();
  const maxDaysToSearch = 14;

  // Get valid time blocks for the category
  let validBlocks = timeBlocks;
  if (categoryId) {
    const category = categories.find(c => c.id === categoryId);
    if (category && category.time_block_ids.length > 0) {
      validBlocks = timeBlocks.filter(b => category.time_block_ids.includes(b.id));
    }
  }

  if (validBlocks.length === 0) {
    // No valid blocks - schedule for tomorrow at 9am
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);
    return tomorrow;
  }

  for (let dayOffset = 0; dayOffset < maxDaysToSearch; dayOffset++) {
    const checkDate = new Date(now);
    checkDate.setDate(checkDate.getDate() + dayOffset);
    const dayOfWeek = checkDate.getDay();
    const adjustedDay = dayOfWeek === 0 ? 7 : dayOfWeek; // Convert Sunday from 0 to 7

    for (const block of validBlocks) {
      if (!block.days_of_week.includes(adjustedDay)) continue;

      const [startHour, startMin] = block.start_time.split(':').map(Number);
      const [endHour, endMin] = block.end_time.split(':').map(Number);

      const slotStart = new Date(checkDate);
      slotStart.setHours(startHour, startMin, 0, 0);

      // If today, adjust start time if block already started
      if (dayOffset === 0 && slotStart <= now) {
        slotStart.setTime(now.getTime());
        slotStart.setMinutes(slotStart.getMinutes() + 5);
        slotStart.setSeconds(0, 0);
      }

      const blockEnd = new Date(checkDate);
      blockEnd.setHours(endHour, endMin, 0, 0);

      if (slotStart >= blockEnd) continue;

      const availableMinutes = (blockEnd.getTime() - slotStart.getTime()) / (1000 * 60);
      if (availableMinutes >= durationMinutes) {
        return slotStart;
      }
    }
  }

  return null;
}

function TaskModal({ task, categories, timeBlocks, onSave, onDelete, onClose }: {
  task: Task | null;
  categories: Category[];
  timeBlocks: TimeBlock[];
  onSave: (data: Partial<Task>) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [categoryId, setCategoryId] = useState<number | ''>(task?.category_id || '');
  const [estimatedMinutes, setEstimatedMinutes] = useState(task?.estimated_minutes || 30);
  const [scheduledDate, setScheduledDate] = useState(task?.scheduled_at ? task.scheduled_at.split('T')[0] : '');
  const [scheduledTime, setScheduledTime] = useState(task?.scheduled_at ? task.scheduled_at.split('T')[1]?.slice(0, 5) || '' : '');
  const [priority, setPriority] = useState(task?.priority || 2);
  const [autoSchedule, setAutoSchedule] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let scheduled_at: string | null = null;

    if (autoSchedule) {
      const nextSlot = findNextAvailableSlot(timeBlocks, categories, categoryId, estimatedMinutes);
      if (nextSlot) {
        scheduled_at = nextSlot.toISOString();
      }
    } else if (scheduledDate && scheduledTime) {
      scheduled_at = new Date(`${scheduledDate}T${scheduledTime}`).toISOString();
    }

    onSave({
      title,
      description,
      category_id: categoryId || null,
      estimated_minutes: estimatedMinutes,
      scheduled_at,
      priority,
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{task ? 'Edit Task' : 'New Task'}</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label>Title</label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="What needs to be done?"
                required
                autoFocus
              />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Add details..."
                rows={3}
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Category</label>
                <select value={categoryId} onChange={e => setCategoryId(e.target.value ? Number(e.target.value) : '')}>
                  <option value="">No category</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Duration (min)</label>
                <input
                  type="number"
                  value={estimatedMinutes}
                  onChange={e => setEstimatedMinutes(Number(e.target.value))}
                  min={5}
                  step={5}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="checkbox-item" style={{ cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={autoSchedule}
                  onChange={e => setAutoSchedule(e.target.checked)}
                />
                Auto-schedule to next available time
              </label>
              {autoSchedule && categoryId && (
                <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                  Will be scheduled to the next available slot for this category
                </p>
              )}
              {autoSchedule && !categoryId && (
                <p style={{ fontSize: '0.75rem', color: 'var(--warning)', marginTop: '0.25rem' }}>
                  Select a category for smarter scheduling, or it will default to tomorrow 9am
                </p>
              )}
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Date</label>
                <input
                  type="date"
                  value={scheduledDate}
                  onChange={e => setScheduledDate(e.target.value)}
                  disabled={autoSchedule}
                  style={autoSchedule ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
                />
              </div>
              <div className="form-group">
                <label>Time</label>
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={e => setScheduledTime(e.target.value)}
                  disabled={autoSchedule}
                  style={autoSchedule ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
                />
              </div>
            </div>
            <div className="form-group">
              <label>Priority</label>
              <select value={priority} onChange={e => setPriority(Number(e.target.value))}>
                <option value={1}>Low</option>
                <option value={2}>Medium</option>
                <option value={3}>High</option>
              </select>
            </div>
          </div>
          <div className="modal-footer">
            {onDelete && (
              <button type="button" className="btn btn-danger" onClick={onDelete}>
                Delete
              </button>
            )}
            <div style={{ flex: 1 }} />
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {task ? 'Save' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// TimeBlock Modal
function TimeBlockModal({ block, onSave, onDelete, onClose }: {
  block: TimeBlock | null;
  onSave: (data: Omit<TimeBlock, 'id' | 'user_id' | 'created_at'>) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(block?.name || '');
  const [color, setColor] = useState(block?.color || COLORS[0]);
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(block?.days_of_week || [1, 2, 3, 4, 5]);
  const [startTime, setStartTime] = useState(block?.start_time || '09:00');
  const [endTime, setEndTime] = useState(block?.end_time || '17:00');

  const toggleDay = (day: number) => {
    setDaysOfWeek(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort()
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ name, color, days_of_week: daysOfWeek, start_time: startTime, end_time: endTime });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{block ? 'Edit Time Block' : 'New Time Block'}</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label>Name</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g., Work, Personal, Gym"
                required
                autoFocus
              />
            </div>
            <div className="form-group">
              <label>Color</label>
              <div className="color-picker">
                {COLORS.map(c => (
                  <div
                    key={c}
                    className={`color-option ${color === c ? 'selected' : ''}`}
                    style={{ background: c }}
                    onClick={() => setColor(c)}
                  />
                ))}
              </div>
            </div>
            <div className="form-group">
              <label>Days</label>
              <div className="checkbox-group">
                {([1, 2, 3, 4, 5, 6, 7] as DayOfWeek[]).map(day => (
                  <label key={day} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={daysOfWeek.includes(day)}
                      onChange={() => toggleDay(day)}
                    />
                    {DAY_NAMES[day]}
                  </label>
                ))}
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Start Time</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={e => setStartTime(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>End Time</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={e => setEndTime(e.target.value)}
                  required
                />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            {onDelete && (
              <button type="button" className="btn btn-danger" onClick={onDelete}>
                Delete
              </button>
            )}
            <div style={{ flex: 1 }} />
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {block ? 'Save' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Category Modal
function CategoryModal({ category, timeBlocks, onSave, onDelete, onClose }: {
  category: Category | null;
  timeBlocks: TimeBlock[];
  onSave: (data: Omit<Category, 'id' | 'user_id' | 'created_at'>) => void;
  onDelete?: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(category?.name || '');
  const [color, setColor] = useState(category?.color || COLORS[1]);
  const [timeBlockIds, setTimeBlockIds] = useState<number[]>(category?.time_block_ids || []);

  const toggleBlock = (id: number) => {
    setTimeBlockIds(prev =>
      prev.includes(id) ? prev.filter(b => b !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ name, color, time_block_ids: timeBlockIds });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{category ? 'Edit Category' : 'New Category'}</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label>Name</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g., Work Tasks, Personal Errands"
                required
                autoFocus
              />
            </div>
            <div className="form-group">
              <label>Color</label>
              <div className="color-picker">
                {COLORS.map(c => (
                  <div
                    key={c}
                    className={`color-option ${color === c ? 'selected' : ''}`}
                    style={{ background: c }}
                    onClick={() => setColor(c)}
                  />
                ))}
              </div>
            </div>
            <div className="form-group">
              <label>Valid Time Blocks (when can these tasks be scheduled?)</label>
              {timeBlocks.length === 0 ? (
                <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  No time blocks defined. Create time blocks first.
                </p>
              ) : (
                <div className="checkbox-group" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                  {timeBlocks.map(block => (
                    <label key={block.id} className="checkbox-item">
                      <input
                        type="checkbox"
                        checked={timeBlockIds.includes(block.id)}
                        onChange={() => toggleBlock(block.id)}
                      />
                      <span style={{ display: 'inline-block', width: 12, height: 12, background: block.color, borderRadius: '50%', marginRight: 4 }} />
                      {block.name}
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="modal-footer">
            {onDelete && (
              <button type="button" className="btn btn-danger" onClick={onDelete}>
                Delete
              </button>
            )}
            <div style={{ flex: 1 }} />
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {category ? 'Save' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Sync Modal
function SyncModal({ onSync, onClose }: {
  onSync: (code: string) => void;
  onClose: () => void;
}) {
  const [code, setCode] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim()) {
      onSync(code.trim());
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Sync with Another Device</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <p style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>
              Enter the user code from your other device to sync your tasks.
            </p>
            <div className="form-group">
              <label>User Code</label>
              <input
                type="text"
                value={code}
                onChange={e => setCode(e.target.value)}
                placeholder="Enter 8-character code"
                autoFocus
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Sync
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default App;
