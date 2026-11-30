import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  MapPin,
  Trash2,
  Edit2,
  CheckCircle2,
  Circle,
  Repeat,
  Flame,
  Zap,
  Calendar as CalendarIcon,
  Columns,
  LayoutGrid,
  CalendarDays,
  Users,
} from 'lucide-react';
import { UnifiedTask, FamilyMember, FamilyCategory } from '../types';
import { playChimeSound } from '../utils/notifications';

interface CalendarViewProps {
  tasks: UnifiedTask[];
  members: FamilyMember[];
  categories: FamilyCategory[];
  onAddTask: (defaultDate?: string) => void;
  onEditTask: (task: UnifiedTask) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleComplete: (task: UnifiedTask, dateStr: string) => void;
}

const DAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Timezone-safe local date formatting and parsing
const formatLocalDate = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const parseLocalDate = (str: string): Date => {
  if (!str) return new Date();
  const parts = str.split('-').map(Number);
  if (parts.length === 3) {
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
  }
  return new Date();
};

export const CalendarView: React.FC<CalendarViewProps> = ({
  tasks,
  members,
  categories,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onToggleComplete,
}) => {
  const [calendarMode, setCalendarMode] = useState<'day' | 'week' | 'month'>('day');
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => formatLocalDate(new Date()));
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedAssignee, setSelectedAssignee] = useState<string>('all');

  const parentMembers = members.filter((m) => m.isPartner || m.role === 'parent');

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Navigation handlers depending on calendarMode (Day / Week / Month)
  const prevPeriod = () => {
    if (calendarMode === 'day') {
      const current = parseLocalDate(selectedDateStr);
      current.setDate(current.getDate() - 1);
      const str = formatLocalDate(current);
      setSelectedDateStr(str);
      setCurrentDate(current);
    } else if (calendarMode === 'week') {
      const prevWeek = new Date(currentDate);
      prevWeek.setDate(prevWeek.getDate() - 7);
      setCurrentDate(prevWeek);
      setSelectedDateStr(formatLocalDate(prevWeek));
    } else {
      const prevMonth = new Date(year, month - 1, 1, 12, 0, 0);
      setCurrentDate(prevMonth);
    }
  };

  const nextPeriod = () => {
    if (calendarMode === 'day') {
      const current = parseLocalDate(selectedDateStr);
      current.setDate(current.getDate() + 1);
      const str = formatLocalDate(current);
      setSelectedDateStr(str);
      setCurrentDate(current);
    } else if (calendarMode === 'week') {
      const nextWeek = new Date(currentDate);
      nextWeek.setDate(nextWeek.getDate() + 7);
      setCurrentDate(nextWeek);
      setSelectedDateStr(formatLocalDate(nextWeek));
    } else {
      const nextMonth = new Date(year, month + 1, 1, 12, 0, 0);
      setCurrentDate(nextMonth);
    }
  };

  const goToToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDateStr(formatLocalDate(today));
  };

  // Month days calculation
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);
  const daysInMonth = lastDayOfMonth.getDate();
  const startingDayIndex = (firstDayOfMonth.getDay() + 6) % 7; // Monday = 0

  // Week days calculation (Monday to Sunday)
  const currentDayOfWeek = (currentDate.getDay() + 6) % 7;
  const weekStart = new Date(currentDate);
  weekStart.setDate(currentDate.getDate() - currentDayOfWeek);

  const weekDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return {
      date: d,
      dateStr: formatLocalDate(d),
      dayName: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i],
      dayNum: d.getDate(),
    };
  });

  const monthName = currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  // Filter tasks by Assignee and Category
  const baseFilteredTasks = tasks.filter((t) => {
    if (selectedCategory !== 'all' && (!t.categories || !t.categories.includes(selectedCategory))) {
      return false;
    }
    if (selectedAssignee !== 'all' && t.assignedTo !== selectedAssignee) {
      return false;
    }
    return true;
  });

  // Check if a task occurs on a given date (Both one-off tasks and recurring routines!)
  const doesTaskOccurOnDate = (task: UnifiedTask, dateStr: string): boolean => {
    if (!task.isRecurring) {
      return task.date === dateStr;
    }

    // It's a recurring routine
    if (!task.recurrence) return true;
    const d = parseLocalDate(dateStr);
    const dayOfWeekShort = DAY_NAMES_SHORT[d.getDay()];
    const isWeekend = d.getDay() === 0 || d.getDay() === 6;

    switch (task.recurrence.type) {
      case 'daily':
        return true;
      case 'weekdays':
        return !isWeekend;
      case 'weekly':
        const createdDay = new Date(task.createdAt).getDay();
        return d.getDay() === createdDay;
      case 'custom':
        if (task.recurrence.customDays && task.recurrence.customDays.length > 0) {
          return task.recurrence.customDays.includes(dayOfWeekShort);
        }
        return true;
      default:
        return true;
    }
  };

  const getTasksForDate = (dateStr: string) => {
    return baseFilteredTasks.filter((t) => doesTaskOccurOnDate(t, dateStr));
  };

  // Check if task is completed on that specific date
  const isTaskCompletedOnDate = (task: UnifiedTask, dateStr: string): boolean => {
    if (!task.isRecurring) {
      return Boolean(task.completed);
    }
    return Boolean(task.completedDates && task.completedDates.includes(dateStr));
  };

  const selectedDateTasks = getTasksForDate(selectedDateStr);
  const getCategory = (id: string) => categories.find((c) => c.id === id);
  const getMember = (id: string) => members.find((m) => m.id === id);

  const handleToggle = (task: UnifiedTask, dateStr: string) => {
    playChimeSound();
    onToggleComplete(task, dateStr);
  };

  const dayDateObj = parseLocalDate(selectedDateStr);
  const dayDisplayTitle = dayDateObj.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      
      {/* Top Controls: Day/Week/Month Switcher, Navigation, Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white rounded-3xl p-5 border border-slate-200 shadow-xs">
        
        {/* Navigation & Mode Toggle */}
        <div className="flex flex-wrap items-center gap-3">
          
          {/* Day | Week | Month Toggle (Requested: Full Width, Daily next to Week & Month) */}
          <div className="flex bg-slate-100 p-1 rounded-2xl">
            <button
              onClick={() => setCalendarMode('day')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                calendarMode === 'day'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5 text-teal-600" />
              <span>Day</span>
            </button>

            <button
              onClick={() => setCalendarMode('week')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                calendarMode === 'week'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Columns className="w-3.5 h-3.5 text-indigo-600" />
              <span>Week</span>
            </button>

            <button
              onClick={() => setCalendarMode('month')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                calendarMode === 'month'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 text-purple-600" />
              <span>Month</span>
            </button>
          </div>

          {/* Navigation Arrows */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={prevPeriod}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
              title="Previous"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight min-w-[160px] text-center">
              {calendarMode === 'day'
                ? parseLocalDate(selectedDateStr).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })
                : calendarMode === 'week'
                ? `${weekDays[0].dayNum} - ${weekDays[6].dayNum} ${monthName}`
                : monthName}
            </h2>

            <button
              onClick={nextPeriod}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer"
              title="Next"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <button
              onClick={goToToday}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Today
            </button>
          </div>
        </div>

        {/* Filters: Assignee */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1 flex items-center gap-1">
            <Users className="w-3 h-3" />
            Assignee:
          </span>

          <button
            onClick={() => setSelectedAssignee('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              selectedAssignee === 'all'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All
          </button>

          {parentMembers.map((parent) => (
            <button
              key={parent.id}
              onClick={() => setSelectedAssignee(parent.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-all ${
                selectedAssignee === parent.id
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span className={`w-4 h-4 rounded-md text-[10px] font-black flex items-center justify-center ${
                selectedAssignee === parent.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
              }`}>
                {parent.avatar || parent.name.charAt(0)}
              </span>
              <span>{parent.name}</span>
            </button>
          ))}
        </div>

        {/* Add Event/Task Button */}
        <button
          onClick={() => onAddTask(selectedDateStr)}
          className="flex items-center justify-center gap-2 px-4 py-2 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-500/20 transition-all active:scale-95 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add to Calendar
        </button>
      </div>

      {/* Category Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
            selectedCategory === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          All Categories
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setSelectedCategory(c.id)}
            className={`px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition-all ${
              selectedCategory === c.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <span>{c.icon}</span>
            <span>{c.name}</span>
          </button>
        ))}
      </div>

      {/* FULL-WIDTH CALENDAR DISPLAY: Day / Week / Month (Day schedule drawer removed) */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-xs">
        
        {/* 1. DAILY FULL-WIDTH VIEW */}
        {calendarMode === 'day' && (
          <div className="space-y-5">
            {/* Day Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  {dayDisplayTitle}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedDateTasks.length} total responsibilities active on this date •{' '}
                  {selectedDateTasks.filter((t) => isTaskCompletedOnDate(t, selectedDateStr)).length} completed
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={selectedDateStr}
                  onChange={(e) => {
                    if (e.target.value) {
                      setSelectedDateStr(e.target.value);
                      setCurrentDate(parseLocalDate(e.target.value));
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-slate-50 cursor-pointer"
                />
                <button
                  onClick={() => onAddTask(selectedDateStr)}
                  className="px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-colors flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Item
                </button>
              </div>
            </div>

            {/* Daily Tasks List (Full Width, Easy to Read) */}
            {selectedDateTasks.length === 0 ? (
              <div className="text-center py-14">
                <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                  <CalendarDays className="w-6 h-6" />
                </div>
                <h4 className="text-base font-bold text-slate-800">
                  No routines or events active for this day
                </h4>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  Enjoy the day, or add a routine / appointment to your family calendar.
                </p>
                <button
                  onClick={() => onAddTask(selectedDateStr)}
                  className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors"
                >
                  + Add to this date
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {selectedDateTasks.map((task) => {
                  const assignee = getMember(task.assignedTo);
                  const isDone = isTaskCompletedOnDate(task, selectedDateStr);
                  const isHigh = task.priority === 'high';

                  return (
                    <div
                      key={task.id}
                      className={`p-4 rounded-3xl border transition-all flex flex-col justify-between ${
                        isDone
                          ? 'bg-slate-50/70 border-slate-200 opacity-60'
                          : task.isRecurring
                          ? 'bg-teal-50/30 border-teal-200 shadow-2xs hover:border-teal-300'
                          : 'bg-white border-slate-200 shadow-xs hover:border-slate-300'
                      }`}
                    >
                      <div>
                        {/* Tags & Badges */}
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="flex flex-wrap items-center gap-1">
                            {task.isRecurring && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-teal-100 text-teal-800 flex items-center gap-1">
                                <Repeat className="w-2.5 h-2.5" /> Routine
                              </span>
                            )}

                            {task.categories?.map((catId) => {
                              const cat = getCategory(catId);
                              if (!cat) return null;
                              return (
                                <span
                                  key={cat.id}
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${cat.bgLight}`}
                                >
                                  {cat.icon} {cat.name}
                                </span>
                              );
                            })}
                          </div>

                          {isHigh ? (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-100 text-amber-800 flex items-center gap-0.5 shrink-0">
                              <Flame className="w-2.5 h-2.5 fill-amber-600 text-amber-600" /> High
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-500 flex items-center gap-0.5 shrink-0">
                              <Zap className="w-2.5 h-2.5 text-slate-400" /> Standard
                            </span>
                          )}
                        </div>

                        {/* Title & Checkbox (Both recurring routines and one-offs can be marked as done!) */}
                        <div className="flex items-start gap-3 mt-1.5">
                          <button
                            onClick={() => handleToggle(task, selectedDateStr)}
                            className="mt-0.5 text-slate-400 hover:text-teal-600 transition-colors focus:outline-hidden"
                            title={isDone ? 'Mark as pending' : 'Mark as done for today'}
                          >
                            {isDone ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-500 fill-emerald-100" />
                            ) : (
                              <Circle className="w-5 h-5 hover:stroke-teal-600" />
                            )}
                          </button>

                          <div className="flex-1 min-w-0">
                            <h4
                              className={`font-bold text-sm leading-snug ${
                                isDone ? 'line-through text-slate-400' : 'text-slate-900'
                              }`}
                            >
                              {task.title}
                            </h4>

                            {task.description && (
                              <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                                {task.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Footer: Time, Assignee, Location, Actions */}
                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-extrabold flex items-center justify-center shrink-0 border border-slate-200">
                            {assignee?.avatar || assignee?.name?.charAt(0) || 'U'}
                          </div>
                          <span className="font-bold text-slate-800 text-[11px] truncate max-w-[100px]">
                            {assignee?.name}
                          </span>
                          {task.time && (
                            <span className="text-slate-500 font-semibold text-[11px]">
                              • {task.time}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => onEditTask(task)}
                            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteTask(task.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 2. WEEKLY FULL-WIDTH VIEW (7 Columns) */}
        {calendarMode === 'week' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-7 gap-2.5">
              {weekDays.map((wd) => {
                const dayTasks = getTasksForDate(wd.dateStr);
                const isSelected = selectedDateStr === wd.dateStr;
                const isToday = new Date().toISOString().split('T')[0] === wd.dateStr;

                return (
                  <div
                    key={wd.dateStr}
                    onClick={() => setSelectedDateStr(wd.dateStr)}
                    className={`rounded-2xl p-3 border transition-all cursor-pointer flex flex-col justify-start space-y-2 min-h-[420px] ${
                      isSelected
                        ? 'bg-indigo-50/70 border-indigo-400 ring-2 ring-indigo-400/20 shadow-xs'
                        : 'bg-slate-50/50 border-slate-200 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <div className="text-center pb-2 border-b border-slate-200/60">
                      <div className="text-[11px] font-bold text-slate-400 uppercase">
                        {wd.dayName}
                      </div>
                      <div
                        className={`text-sm font-extrabold w-7 h-7 mx-auto rounded-full flex items-center justify-center mt-0.5 ${
                          isToday
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : isSelected
                            ? 'text-indigo-900 font-black'
                            : 'text-slate-800'
                        }`}
                      >
                        {wd.dayNum}
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {dayTasks.length} item{dayTasks.length !== 1 ? 's' : ''}
                      </span>
                    </div>

                    {/* Tasks in this day */}
                    <div className="space-y-2 overflow-y-auto max-h-[360px] scrollbar-none">
                      {dayTasks.map((task) => {
                        const isDone = isTaskCompletedOnDate(task, wd.dateStr);
                        const firstCat = task.categories ? getCategory(task.categories[0]) : null;

                        return (
                          <div
                            key={task.id}
                            className={`p-2 rounded-xl border text-[11px] font-bold flex items-start gap-1.5 transition-all ${
                              isDone
                                ? 'bg-slate-100 border-slate-200 text-slate-400 line-through opacity-70'
                                : task.isRecurring
                                ? 'bg-teal-50 border-teal-200 text-teal-950'
                                : 'bg-white border-slate-200 text-indigo-950 shadow-2xs'
                            }`}
                          >
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggle(task, wd.dateStr);
                              }}
                              className="mt-0.5 shrink-0 text-slate-400 hover:text-teal-600"
                            >
                              {isDone ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 fill-emerald-100" />
                              ) : (
                                <Circle className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <div className="flex-1 min-w-0">
                              <div className="line-clamp-2 leading-snug break-words text-slate-900">{task.title}</div>
                              {task.time && (
                                <div className="text-[9px] text-slate-500 font-normal mt-0.5">
                                  {task.time}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. MONTHLY FULL-WIDTH GRID */}
        {calendarMode === 'month' && (
          <div className="space-y-2">
            {/* Headers */}
            <div className="grid grid-cols-7 mb-2 text-center text-xs font-bold text-slate-400 uppercase tracking-wider">
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span className="text-indigo-600">Sat</span>
              <span className="text-indigo-600">Sun</span>
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: startingDayIndex }).map((_, i) => (
                <div key={`empty-${i}`} className="min-h-[90px] p-1 rounded-2xl bg-slate-50/50" />
              ))}

              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const dayDateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                const dayTasks = getTasksForDate(dayDateStr);
                const isSelected = selectedDateStr === dayDateStr;
                const isToday = formatLocalDate(new Date()) === dayDateStr;

                return (
                  <div
                    key={dayDateStr}
                    onClick={() => {
                      setSelectedDateStr(dayDateStr);
                      setCalendarMode('day'); // Switch to day view for easy reading on click!
                    }}
                    className={`min-h-[105px] sm:min-h-[125px] p-2 rounded-2xl transition-all cursor-pointer flex flex-col justify-between border ${
                      isSelected
                        ? 'bg-indigo-50/70 border-indigo-400 ring-2 ring-indigo-400/20 shadow-xs'
                        : 'bg-white border-slate-100 hover:border-slate-300 hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                          isToday
                            ? 'bg-indigo-600 text-white font-extrabold shadow-xs'
                            : isSelected
                            ? 'text-indigo-900 font-extrabold'
                            : 'text-slate-700'
                        }`}
                      >
                        {dayNum}
                      </span>

                      {dayTasks.length > 0 && (
                        <span className="text-[10px] font-bold text-indigo-700 bg-indigo-100 px-1.5 py-0.2 rounded-md">
                          {dayTasks.length}
                        </span>
                      )}
                    </div>

                    {/* Preview Pills with 2 lines readable */}
                    <div className="space-y-1 mt-1 overflow-hidden">
                      {dayTasks.slice(0, 2).map((task) => {
                        const isDone = isTaskCompletedOnDate(task, dayDateStr);
                        return (
                          <div
                            key={task.id}
                            className={`text-[10px] font-bold rounded-lg px-1.5 py-1 flex items-start gap-1 transition-colors ${
                              isDone
                                ? 'line-through bg-slate-100 text-slate-400'
                                : task.isRecurring
                                ? 'bg-teal-100/70 text-teal-950 hover:bg-teal-100'
                                : 'bg-indigo-100/70 text-indigo-950 hover:bg-indigo-100'
                            }`}
                          >
                            <span className="shrink-0 mt-0.5">
                              {task.isRecurring ? (
                                <Repeat className="w-2.5 h-2.5 text-teal-700 inline" />
                              ) : (
                                <CalendarIcon className="w-2.5 h-2.5 text-indigo-700 inline" />
                              )}
                            </span>
                            <span className="line-clamp-2 leading-tight break-words">{task.title}</span>
                          </div>
                        );
                      })}
                      {dayTasks.length > 2 && (
                        <div className="text-[9px] font-bold text-slate-400 pl-1">
                          +{dayTasks.length - 2} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
