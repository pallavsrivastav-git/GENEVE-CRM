import React, { useState } from 'react';
import { useCRM } from '../context/CRMContext';
import { Task } from '../types/crm';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  User,
  Building2,
  X,
  Search,
  Check,
  Zap,
  Tag,
  Flag,
  CalendarDays,
  Grid,
  ListFilter,
} from 'lucide-react';

export const CalendarView: React.FC = () => {
  const { leads, addTask, updateTaskStatus, allUsers, currentUser } = useCRM();

  // Navigation Date state
  const [currentDate, setCurrentDate] = useState<Date>(new Date(2026, 6, 31)); // Default July 31, 2026
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');

  // Filter & Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterLead, setFilterLead] = useState<string>('all');

  // Modal states
  const [selectedTask, setSelectedTask] = useState<(Task & { leadName?: string; leadId?: string }) | null>(null);
  const [showAddTaskModal, setShowAddTaskModal] = useState(false);
  const [newTaskDate, setNewTaskDate] = useState<string>('2026-07-31');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<Task['priority']>('High');
  const [newTaskLeadId, setNewTaskLeadId] = useState<string>(leads[0]?.id || '');
  const [newTaskAssignedToId, setNewTaskAssignedToId] = useState<string>(currentUser.id);

  // Flatten all tasks from leads and standalone tasks
  const allTasks: (Task & { leadName?: string; companyName?: string })[] = leads.flatMap(l =>
    l.tasks.map(t => ({
      ...t,
      leadName: l.companyName,
      companyName: l.companyName,
    }))
  );

  // Filtered Tasks
  const filteredTasks = allTasks.filter(t => {
    const matchesSearch =
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.companyName && t.companyName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesPriority = filterPriority === 'all' || t.priority === filterPriority;
    const matchesStatus = filterStatus === 'all' || t.status === filterStatus;
    const matchesLead = filterLead === 'all' || t.leadId === filterLead;

    return matchesSearch && matchesPriority && matchesStatus && matchesLead;
  });

  // Calendar Helpers
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Month Navigation
  const handlePrev = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(year, month - 1, 1));
    } else {
      const prevWeek = new Date(currentDate);
      prevWeek.setDate(currentDate.getDate() - 7);
      setCurrentDate(prevWeek);
    }
  };

  const handleNext = () => {
    if (viewMode === 'month') {
      setCurrentDate(new Date(year, month + 1, 1));
    } else {
      const nextWeek = new Date(currentDate);
      nextWeek.setDate(currentDate.getDate() + 7);
      setCurrentDate(nextWeek);
    }
  };

  const handleToday = () => {
    setCurrentDate(new Date(2026, 6, 31)); // Current app simulated date
  };

  // Build Month Grid Matrix
  const firstDayOfMonth = new Date(year, month, 1);
  const startingDay = (firstDayOfMonth.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarDays: { dateStr: string; dayNum: number; isCurrentMonth: boolean; dateObj: Date }[] = [];

  // Previous month padding days
  const prevMonthLastDay = new Date(year, month, 0).getDate();
  for (let i = startingDay - 1; i >= 0; i--) {
    const dayNum = prevMonthLastDay - i;
    const d = new Date(year, month - 1, dayNum);
    calendarDays.push({
      dateStr: d.toISOString().substring(0, 10),
      dayNum,
      isCurrentMonth: false,
      dateObj: d,
    });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const dateObj = new Date(year, month, d);
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    calendarDays.push({
      dateStr,
      dayNum: d,
      isCurrentMonth: true,
      dateObj,
    });
  }

  // Next month padding days to fill 35 or 42 cells
  const remainingCells = (7 - (calendarDays.length % 7)) % 7;
  for (let i = 1; i <= remainingCells; i++) {
    const d = new Date(year, month + 1, i);
    calendarDays.push({
      dateStr: d.toISOString().substring(0, 10),
      dayNum: i,
      isCurrentMonth: false,
      dateObj: d,
    });
  }

  // Week View Days (Monday to Sunday around currentDate)
  const getWeekDays = (baseDate: Date) => {
    const dayOfWeek = (baseDate.getDay() + 6) % 7;
    const monday = new Date(baseDate);
    monday.setDate(baseDate.getDate() - dayOfWeek);

    const week: { dateStr: string; dayName: string; dayNum: number; dateObj: Date }[] = [];
    const names = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateStr = d.toISOString().substring(0, 10);
      week.push({
        dateStr,
        dayName: names[i],
        dayNum: d.getDate(),
        dateObj: d,
      });
    }
    return week;
  };

  const weekDays = getWeekDays(currentDate);

  // Handle open add task for specific date
  const handleOpenAddForDate = (dateStr: string) => {
    setNewTaskDate(dateStr);
    setShowAddTaskModal(true);
  };

  // Handle Create Task
  const handleCreateTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const assignedUser = allUsers.find(u => u.id === newTaskAssignedToId) || currentUser;
    const leadObj = leads.find(l => l.id === newTaskLeadId);

    addTask({
      title: newTaskTitle,
      description: newTaskDescription,
      assignedToId: assignedUser.id,
      assignedToName: assignedUser.name,
      leadId: leadObj?.id,
      leadName: leadObj?.companyName,
      dueDate: newTaskDate,
      priority: newTaskPriority,
      status: 'pending',
    });

    setShowAddTaskModal(false);
    setNewTaskTitle('');
    setNewTaskDescription('');
  };

  const getPriorityColor = (priority: Task['priority']) => {
    switch (priority) {
      case 'High':
        return 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40 border-l-4 border-l-rose-500';
      case 'Medium':
        return 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40 border-l-4 border-l-amber-500';
      case 'Low':
        return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 border-l-4 border-l-emerald-500';
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-600';
    }
  };

  const getPriorityDot = (priority: Task['priority']) => {
    switch (priority) {
      case 'High':
        return 'bg-rose-500';
      case 'Medium':
        return 'bg-amber-500';
      case 'Low':
        return 'bg-emerald-500';
      default:
        return 'bg-slate-400';
    }
  };

  // Stats calculation
  const totalTasksCount = filteredTasks.length;
  const pendingCount = filteredTasks.filter(t => t.status === 'pending').length;
  const inProgressCount = filteredTasks.filter(t => t.status === 'in_progress').length;
  const completedCount = filteredTasks.filter(t => t.status === 'completed').length;
  const highPriorityCount = filteredTasks.filter(t => t.priority === 'High').length;

  return (
    <div className="space-y-6">
      {/* Top Header & View Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Task & Follow-Up Calendar
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Schedule sales outreach, track follow-up deadlines, and manage task workflows visually.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* View Mode Switcher */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setViewMode('month')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                viewMode === 'month'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Month</span>
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                viewMode === 'week'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Week</span>
            </button>
          </div>

          {/* Month / Week Navigation */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
            <button
              onClick={handlePrev}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleToday}
              className="px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg"
            >
              Today
            </button>
            <button
              onClick={handleNext}
              className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-600 dark:text-slate-300"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => {
              setNewTaskDate('2026-07-31');
              setShowAddTaskModal(true);
            }}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/30 flex items-center gap-1.5 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule Follow-Up</span>
          </button>
        </div>
      </div>

      {/* Stats KPI Overview Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Scheduled
            </div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-0.5">
              {totalTasksCount}
            </div>
          </div>
          <div className="p-2.5 bg-indigo-500/10 text-indigo-500 rounded-xl">
            <CalendarIcon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Pending / In-Progress
            </div>
            <div className="text-xl font-extrabold text-amber-500 mt-0.5">
              {pendingCount + inProgressCount}
            </div>
          </div>
          <div className="p-2.5 bg-amber-500/10 text-amber-500 rounded-xl">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              High Priority
            </div>
            <div className="text-xl font-extrabold text-rose-500 mt-0.5">
              {highPriorityCount}
            </div>
          </div>
          <div className="p-2.5 bg-rose-500/10 text-rose-500 rounded-xl">
            <Flag className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Completed
            </div>
            <div className="text-xl font-extrabold text-emerald-500 mt-0.5">
              {completedCount}
            </div>
          </div>
          <div className="p-2.5 bg-emerald-500/10 text-emerald-500 rounded-xl">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search tasks, company name, descriptions..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap text-xs">
          <select
            value={filterPriority}
            onChange={e => setFilterPriority(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200 font-medium focus:outline-none"
          >
            <option value="all">All Priorities</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>

          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200 font-medium focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>

          <select
            value={filterLead}
            onChange={e => setFilterLead(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200 font-medium focus:outline-none"
          >
            <option value="all">All Associated Deals</option>
            {leads.map(l => (
              <option key={l.id} value={l.id}>
                {l.companyName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Active Month Header Display & Priority Color Legend */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
        <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
          {monthNames[month]} {year}
        </h2>
        <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
            High
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            Medium
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            Low
          </span>
        </div>
      </div>

      {/* MONTH VIEW GRID */}
      {viewMode === 'month' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          {/* Day Headers (Mon - Sun) */}
          <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-center text-xs font-bold text-slate-500 dark:text-slate-400 py-2.5">
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
            <div>Sun</div>
          </div>

          {/* Month Day Cells */}
          <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-slate-200 dark:divide-slate-800">
            {calendarDays.map((cd, index) => {
              const dayTasks = filteredTasks.filter(t => t.dueDate === cd.dateStr);
              const isToday = cd.dateStr === '2026-07-31';

              return (
                <div
                  key={index}
                  className={`min-h-[120px] p-2 flex flex-col justify-between transition-colors group ${
                    cd.isCurrentMonth
                      ? 'bg-white dark:bg-slate-900'
                      : 'bg-slate-50/50 dark:bg-slate-950/40 text-slate-400 dark:text-slate-600'
                  } ${isToday ? 'ring-2 ring-indigo-500 inset-0 z-10' : ''}`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                        isToday
                          ? 'bg-indigo-600 text-white'
                          : cd.isCurrentMonth
                          ? 'text-slate-700 dark:text-slate-200'
                          : 'text-slate-400 dark:text-slate-600'
                      }`}
                    >
                      {cd.dayNum}
                    </span>

                    <button
                      onClick={() => handleOpenAddForDate(cd.dateStr)}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-indigo-500 rounded transition-all text-[10px]"
                      title="Add task on this date"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Tasks List inside cell */}
                  <div className="space-y-1 overflow-y-auto max-h-[90px] pr-0.5">
                    {dayTasks.map(task => (
                      <div
                        key={task.id}
                        onClick={() => setSelectedTask(task)}
                        className={`p-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-all hover:scale-[1.02] shadow-sm flex flex-col gap-0.5 ${getPriorityColor(
                          task.priority
                        )} ${task.status === 'completed' ? 'opacity-60 line-through' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1">
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${getPriorityDot(task.priority)}`} />
                            <span className="truncate">{task.title}</span>
                          </span>
                          {task.status === 'completed' ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                          ) : (
                            <Clock className="w-3 h-3 shrink-0" />
                          )}
                        </div>
                        {task.companyName && (
                          <span className="text-[10px] text-slate-600 dark:text-slate-300 truncate">
                            {task.companyName}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  {dayTasks.length === 0 && (
                    <div
                      onClick={() => handleOpenAddForDate(cd.dateStr)}
                      className="flex-1 flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer"
                    >
                      <span className="text-[10px] text-slate-400 font-medium">
                        + Add Task
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* WEEK VIEW GRID */}
      {viewMode === 'week' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="grid grid-cols-7 divide-x divide-slate-200 dark:divide-slate-800">
            {weekDays.map((wd, idx) => {
              const dayTasks = filteredTasks.filter(t => t.dueDate === wd.dateStr);
              const isToday = wd.dateStr === '2026-07-31';

              return (
                <div key={idx} className="min-h-[400px] flex flex-col">
                  {/* Day Header */}
                  <div
                    className={`p-3 border-b border-slate-200 dark:border-slate-800 text-center ${
                      isToday
                        ? 'bg-indigo-500/10 text-indigo-500 font-bold'
                        : 'bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="text-xs font-semibold uppercase">{wd.dayName}</div>
                    <div className="text-lg font-bold">{wd.dayNum}</div>
                  </div>

                  {/* Tasks Column */}
                  <div className="flex-1 p-2 space-y-2 bg-white dark:bg-slate-900">
                    {dayTasks.map(task => (
                      <div
                        key={task.id}
                        onClick={() => setSelectedTask(task)}
                        className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all hover:shadow-md space-y-1.5 ${getPriorityColor(
                          task.priority
                        )} ${task.status === 'completed' ? 'opacity-60 line-through' : ''}`}
                      >
                        <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${getPriorityDot(task.priority)}`} />
                          <span className="truncate">{task.title}</span>
                        </div>
                        {task.companyName && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300">
                            <Building2 className="w-3 h-3 text-indigo-500 dark:text-indigo-400" />
                            <span>{task.companyName}</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between text-[10px] pt-1 border-t border-slate-300/40 dark:border-slate-700/40">
                          <span className="font-mono font-bold">{task.priority} Priority</span>
                          <span className="capitalize">{task.status.replace('_', ' ')}</span>
                        </div>
                      </div>
                    ))}

                    <button
                      onClick={() => handleOpenAddForDate(wd.dateStr)}
                      className="w-full py-2 border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 rounded-xl text-[11px] font-bold text-slate-400 hover:text-indigo-400 transition-colors"
                    >
                      + Add Task
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SCHEDULE NEW TASK MODAL */}
      {showAddTaskModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl animate-fadeIn">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-indigo-500" />
                <span>Schedule Task / Follow-up</span>
              </h3>
              <button
                onClick={() => setShowAddTaskModal(false)}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTaskSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Task Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Follow-up demo call with VP of IT"
                  value={newTaskTitle}
                  onChange={e => setNewTaskTitle(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Associated Deal / Lead
                </label>
                <select
                  value={newTaskLeadId}
                  onChange={e => setNewTaskLeadId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                >
                  {leads.map(l => (
                    <option key={l.id} value={l.id}>
                      {l.companyName} ({l.contactName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={newTaskDate}
                    onChange={e => setNewTaskDate(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Priority
                  </label>
                  <select
                    value={newTaskPriority}
                    onChange={e => setNewTaskPriority(e.target.value as Task['priority'])}
                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Assign To Representative
                </label>
                <select
                  value={newTaskAssignedToId}
                  onChange={e => setNewTaskAssignedToId(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                >
                  {allUsers.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.department})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Task Notes & Context
                </label>
                <textarea
                  rows={3}
                  placeholder="Additional context or agenda items for this follow-up..."
                  value={newTaskDescription}
                  onChange={e => setNewTaskDescription(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddTaskModal(false)}
                  className="px-4 py-2 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl shadow-md shadow-indigo-600/30"
                >
                  Schedule Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TASK DETAIL / STATUS MODAL */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl animate-fadeIn">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md uppercase border ${getPriorityColor(selectedTask.priority)}`}>
                  {selectedTask.priority}
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {selectedTask.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedTask(null)}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
              {selectedTask.companyName && (
                <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                  <span className="text-slate-400 font-medium">Deal / Company:</span>
                  <span className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-indigo-400" />
                    {selectedTask.companyName}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <span className="text-slate-400 font-medium">Due Date:</span>
                <span className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1 font-mono">
                  <CalendarIcon className="w-3.5 h-3.5 text-amber-400" />
                  {selectedTask.dueDate}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                <span className="text-slate-400 font-medium">Assigned Representative:</span>
                <span className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-cyan-400" />
                  {selectedTask.assignedToName}
                </span>
              </div>

              {selectedTask.description && (
                <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl text-slate-700 dark:text-slate-300">
                  <div className="font-bold text-[11px] text-slate-400 mb-1">Description:</div>
                  <p>{selectedTask.description}</p>
                </div>
              )}
            </div>

            {/* Change Status Actions */}
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400">
                Update Task Status:
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => {
                    updateTaskStatus(selectedTask.id, 'pending');
                    setSelectedTask(prev => prev ? { ...prev, status: 'pending' } : null);
                  }}
                  className={`py-2 px-2 text-xs font-bold rounded-xl border flex items-center justify-center gap-1 ${
                    selectedTask.status === 'pending'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-transparent'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Pending</span>
                </button>

                <button
                  onClick={() => {
                    updateTaskStatus(selectedTask.id, 'in_progress');
                    setSelectedTask(prev => prev ? { ...prev, status: 'in_progress' } : null);
                  }}
                  className={`py-2 px-2 text-xs font-bold rounded-xl border flex items-center justify-center gap-1 ${
                    selectedTask.status === 'in_progress'
                      ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-transparent'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>In Progress</span>
                </button>

                <button
                  onClick={() => {
                    updateTaskStatus(selectedTask.id, 'completed');
                    setSelectedTask(prev => prev ? { ...prev, status: 'completed' } : null);
                  }}
                  className={`py-2 px-2 text-xs font-bold rounded-xl border flex items-center justify-center gap-1 ${
                    selectedTask.status === 'completed'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-transparent'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Completed</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
