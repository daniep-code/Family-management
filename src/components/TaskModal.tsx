import React, { useState, useEffect } from 'react';
import { X, Calendar, Clock, MapPin, Repeat, Check, Flame, Zap, Sparkles } from 'lucide-react';
import { UnifiedTask, FamilyMember, FamilyCategory, Priority, RecurrenceType } from '../types';
import { stripEmojis } from '../utils/sanitize';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (task: UnifiedTask) => void;
  taskToEdit?: UnifiedTask | null;
  presetData?: Partial<UnifiedTask> | null;
  members: FamilyMember[];
  categories: FamilyCategory[];
  familyId: string;
}

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  onClose,
  onSave,
  taskToEdit,
  presetData,
  members,
  categories,
  familyId,
}) => {
  const parentMembers = members.filter((m) => m.isPartner || m.role === 'parent');
  const defaultParent = parentMembers[0]?.id || '';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [assignedTo, setAssignedTo] = useState<string>(defaultParent);
  const [priority, setPriority] = useState<Priority>('low');
  const [isRecurring, setIsRecurring] = useState<boolean>(true);

  // Recurrence
  const [recurrenceType, setRecurrenceType] = useState<RecurrenceType>('daily');
  const [customDays, setCustomDays] = useState<string[]>(['Mon', 'Wed', 'Fri']);
  const [customNotes, setCustomNotes] = useState<string>('');

  // One-off schedule details
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState<string>('10:00');
  const [endTime, setEndTime] = useState<string>('11:00');
  const [location, setLocation] = useState<string>('');

  useEffect(() => {
    if (taskToEdit) {
      setTitle(taskToEdit.title);
      setDescription(taskToEdit.description || '');
      setSelectedCategories(taskToEdit.categories || []);
      setAssignedTo(taskToEdit.assignedTo || defaultParent);
      setPriority(taskToEdit.priority === 'high' ? 'high' : 'low');
      setIsRecurring(Boolean(taskToEdit.isRecurring));
      if (taskToEdit.recurrence) {
        setRecurrenceType(taskToEdit.recurrence.type || 'daily');
        setCustomDays(taskToEdit.recurrence.customDays || ['Mon', 'Wed', 'Fri']);
        setCustomNotes(taskToEdit.recurrence.notes || '');
      }
      setDate(taskToEdit.date || new Date().toISOString().split('T')[0]);
      setTime(taskToEdit.time || '10:00');
      setEndTime(taskToEdit.endTime || '11:00');
      setLocation(taskToEdit.location || '');
    } else if (presetData) {
      setTitle(presetData.title || '');
      setDescription(presetData.description || '');
      setSelectedCategories(presetData.categories || []);
      setAssignedTo(presetData.assignedTo || defaultParent);
      setPriority(presetData.priority === 'high' ? 'high' : 'low');
      setIsRecurring(presetData.isRecurring !== undefined ? presetData.isRecurring : true);
      if (presetData.recurrence) {
        setRecurrenceType(presetData.recurrence.type || 'daily');
        setCustomDays(presetData.recurrence.customDays || ['Mon', 'Wed', 'Fri']);
        setCustomNotes(presetData.recurrence.notes || '');
      }
      setDate(presetData.date || new Date().toISOString().split('T')[0]);
      setTime(presetData.time || '10:00');
      setEndTime(presetData.endTime || '11:00');
      setLocation(presetData.location || '');
    } else {
      setTitle('');
      setDescription('');
      setSelectedCategories(categories.slice(0, 1).map((c) => c.id));
      setAssignedTo(defaultParent);
      setPriority('low');
      setIsRecurring(true);
      setRecurrenceType('daily');
      setCustomDays(['Mon', 'Wed', 'Fri']);
      setCustomNotes('');
      setDate(new Date().toISOString().split('T')[0]);
      setTime('10:00');
      setEndTime('11:00');
      setLocation('');
    }
  }, [taskToEdit, presetData, isOpen, categories, defaultParent]);

  if (!isOpen) return null;

  const toggleCategory = (catId: string) => {
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const toggleDay = (day: string) => {
    setCustomDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = stripEmojis(title).trim();
    if (!cleanTitle) return;

    const task: UnifiedTask = {
      id: taskToEdit ? taskToEdit.id : `item_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: cleanTitle,
      description: stripEmojis(description).trim() || undefined,
      categories: selectedCategories,
      assignedTo: assignedTo || defaultParent,
      priority,
      isRecurring,
      recurrence: isRecurring
        ? {
            type: recurrenceType,
            customDays: recurrenceType === 'custom' ? customDays : undefined,
            notes: recurrenceType === 'custom' ? stripEmojis(customNotes).trim() : undefined,
          }
        : undefined,
      date: !isRecurring ? date : undefined,
      time: !isRecurring ? time : undefined,
      endTime: !isRecurring && endTime ? endTime : undefined,
      location: !isRecurring && location.trim() ? stripEmojis(location).trim() : undefined,
      completed: taskToEdit ? taskToEdit.completed : false,
      completedBy: taskToEdit?.completedBy,
      completedAt: taskToEdit?.completedAt,
      createdAt: taskToEdit ? taskToEdit.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      familyId,
    };

    onSave(task);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <h3 className="font-extrabold text-base text-slate-800">
              {taskToEdit ? 'Edit Task or Routine' : 'New Task or Routine'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[78vh] overflow-y-auto">
          
          {/* Item Type: Routine (Recurring) vs One-off (Calendar) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Type of responsibility
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
              <button
                type="button"
                onClick={() => setIsRecurring(true)}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  isRecurring
                    ? 'bg-white text-teal-900 shadow-xs border border-teal-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Repeat className="w-4 h-4 text-teal-600" />
                <span>Recurring Routine</span>
              </button>

              <button
                type="button"
                onClick={() => setIsRecurring(false)}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  !isRecurring
                    ? 'bg-white text-indigo-900 shadow-xs border border-indigo-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Calendar className="w-4 h-4 text-indigo-600" />
                <span>One-Off Event</span>
              </button>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Walk dogs, Pediatric Checkup, Grocery shopping..."
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500 bg-white"
            />
          </div>

          {/* Assigned To: PARENTS (If any exist) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Who is in charge? (Parent)
            </label>
            {parentMembers.length === 0 ? (
              <p className="text-xs text-slate-400 bg-slate-50 p-3 rounded-2xl border border-slate-200">
                No parents configured yet. You can add parent members later in Family Settings.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {parentMembers.map((parent) => (
                  <button
                    type="button"
                    key={parent.id}
                    onClick={() => setAssignedTo(parent.id)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl border text-left transition-all cursor-pointer ${
                      assignedTo === parent.id
                        ? 'bg-teal-50 border-teal-500 text-teal-950 ring-2 ring-teal-500/20 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-xl bg-teal-600 text-white font-extrabold flex items-center justify-center text-xs shrink-0">
                      {parent.avatar || parent.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-extrabold text-xs">{parent.name}</div>
                      <span className="text-[10px] text-slate-400 font-semibold">{parent.badge || 'Parent'}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Dedication Level */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Dedication & Time Commitment
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPriority('low')}
                className={`p-3 rounded-2xl border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                  priority === 'low'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Zap className={`w-4 h-4 mt-0.5 ${priority === 'low' ? 'text-amber-300' : 'text-slate-400'}`} />
                <div>
                  <div className="text-xs font-bold">Standard Dedication</div>
                  <div className={`text-[10px] mt-0.5 ${priority === 'low' ? 'text-slate-300' : 'text-slate-400'}`}>
                    Normal daily chores, quick errands (1x weight)
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPriority('high')}
                className={`p-3 rounded-2xl border text-left transition-all flex items-start gap-2.5 cursor-pointer ${
                  priority === 'high'
                    ? 'bg-amber-500 text-white border-amber-600 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Flame className={`w-4 h-4 mt-0.5 ${priority === 'high' ? 'text-white fill-white' : 'text-amber-500'}`} />
                <div>
                  <div className="text-xs font-bold">High Dedication</div>
                  <div className={`text-[10px] mt-0.5 ${priority === 'high' ? 'text-amber-100' : 'text-slate-400'}`}>
                    Heavy mental load, long appointments (2x weight)
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Categories: MULTI-SELECT (If any exist) */}
          {categories.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Categories (Select all that apply)
                </label>
                <span className="text-[11px] text-slate-400">Multiple allowed</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => {
                  const isSelected = selectedCategories.includes(cat.id);
                  return (
                    <button
                      type="button"
                      key={cat.id}
                      onClick={() => toggleCategory(cat.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {cat.icon && <span>{cat.icon}</span>}
                      <span>{cat.name}</span>
                      {isSelected && <Check className="w-3 h-3 text-teal-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recurrence Details (If Recurring) */}
          {isRecurring ? (
            <div className="p-4 rounded-2xl border border-teal-100 bg-teal-50/40 space-y-3">
              <label className="block text-xs font-bold text-teal-900 uppercase tracking-wider">
                Routine Frequency
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {[
                  { id: 'daily', label: 'Every Day' },
                  { id: 'weekdays', label: 'Mon - Fri' },
                  { id: 'weekly', label: 'Once a Week' },
                  { id: 'custom', label: 'Custom' },
                ].map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => setRecurrenceType(rec.id as any)}
                    className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      recurrenceType === rec.id
                        ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {rec.label}
                  </button>
                ))}
              </div>

              {/* Custom Schedule Details */}
              {recurrenceType === 'custom' && (
                <div className="pt-2 border-t border-teal-200/60 space-y-2">
                  <span className="text-xs font-bold text-teal-950">
                    Select active days of the week:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {DAYS_OF_WEEK.map((day) => {
                      const isDaySelected = customDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleDay(day)}
                          className={`w-9 h-8 rounded-lg text-xs font-extrabold border transition-colors cursor-pointer ${
                            isDaySelected
                              ? 'bg-teal-700 text-white border-teal-700'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    value={customNotes}
                    onChange={(e) => setCustomNotes(e.target.value)}
                    placeholder="e.g. Every 2 weeks, on odd weekends, etc."
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 font-semibold"
                  />
                </div>
              )}
            </div>
          ) : (
            /* One-off Scheduling Details */
            <div className="p-4 rounded-2xl border border-indigo-100 bg-indigo-50/40 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-indigo-950 uppercase tracking-wider mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-indigo-950 uppercase tracking-wider mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-indigo-950 uppercase tracking-wider mb-1">
                    End Time
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-indigo-950 uppercase tracking-wider mb-1">
                  Location (Optional)
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Health Clinic, School Gym, Vet..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white"
                />
              </div>
            </div>
          )}

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Notes or Details
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Bring health booklet, specific instructions..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-500 bg-white resize-none"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md shadow-teal-500/20 transition-all active:scale-95 cursor-pointer"
            >
              {taskToEdit ? 'Save Changes' : isRecurring ? 'Create Routine' : 'Add to Calendar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
