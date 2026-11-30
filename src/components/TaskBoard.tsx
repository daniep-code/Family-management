import React, { useState } from 'react';
import {
  Plus,
  Repeat,
  ArrowLeftRight,
  Edit2,
  Trash2,
  Sparkles,
  Flame,
  Zap,
  Users,
  UserPlus,
} from 'lucide-react';
import { UnifiedTask, FamilyMember, FamilyCategory } from '../types';

interface TaskBoardProps {
  tasks: UnifiedTask[];
  members: FamilyMember[];
  categories: FamilyCategory[];
  onAddTask: (preset?: Partial<UnifiedTask>) => void;
  onEditTask: (task: UnifiedTask) => void;
  onDeleteTask: (taskId: string) => void;
  onSwapAssignee: (task: UnifiedTask) => void;
  onOpenSettings?: () => void;
}

export const TaskBoard: React.FC<TaskBoardProps> = ({
  tasks,
  members,
  categories,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onSwapAssignee,
  onOpenSettings,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedAssignee, setSelectedAssignee] = useState<string>('all');

  const parentMembers = members.filter((m) => m.isPartner || m.role === 'parent');

  // Recurring chores only
  const recurringChores = tasks.filter((t) => t.isRecurring);

  // Filter chores by Category AND Assignee
  const filteredChores = recurringChores.filter((t) => {
    if (selectedCategory !== 'all' && (!t.categories || !t.categories.includes(selectedCategory))) {
      return false;
    }
    if (selectedAssignee !== 'all' && t.assignedTo !== selectedAssignee) {
      return false;
    }
    return true;
  });

  const getCategory = (catId: string) => categories.find((c) => c.id === catId);
  const getMember = (memId: string) => members.find((m) => m.id === memId);

  const formatRecurrence = (task: UnifiedTask) => {
    if (!task.recurrence) return 'Routine';
    switch (task.recurrence.type) {
      case 'daily':
        return 'Every Day';
      case 'weekdays':
        return 'Monday to Friday';
      case 'weekly':
        return 'Once a week';
      case 'custom':
        if (task.recurrence.customDays && task.recurrence.customDays.length > 0) {
          return task.recurrence.customDays.join(', ');
        }
        if (task.recurrence.notes) return task.recurrence.notes;
        return 'Custom Schedule';
      default:
        return 'Recurring';
    }
  };

  const renderRoutineCard = (chore: UnifiedTask, currentParent: FamilyMember) => {
    const assignee = getMember(chore.assignedTo) || currentParent;
    const otherParent = parentMembers.find((p) => p.id !== chore.assignedTo);
    const isHigh = chore.priority === 'high';

    return (
      <div
        key={chore.id}
        className="rounded-3xl p-4.5 bg-white border border-slate-200 hover:border-slate-300 hover:shadow-md transition-all flex flex-col justify-between"
      >
        <div>
          {/* Top Row: Multi-Categories & Dedication Weight */}
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="flex flex-wrap items-center gap-1">
              {chore.categories &&
                chore.categories.map((catId) => {
                  const cat = getCategory(catId);
                  if (!cat) return null;
                  return (
                    <span
                      key={cat.id}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        cat.bgLight || 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}
                    >
                      {cat.icon && <span>{cat.icon}</span>}
                      <span>{cat.name}</span>
                    </span>
                  );
                })}
            </div>

            {/* Dedication Weight Badge */}
            {isHigh ? (
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1 shrink-0"
                title="High Dedication (Carries higher weight in balance)"
              >
                <Flame className="w-3 h-3 text-amber-600 fill-amber-600" />
                High Dedication
              </span>
            ) : (
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 flex items-center gap-1 shrink-0"
                title="Standard Dedication"
              >
                <Zap className="w-2.5 h-2.5 text-slate-400" />
                Standard
              </span>
            )}
          </div>

          {/* Chore Title */}
          <h4 className="text-sm font-extrabold text-slate-900 leading-snug">
            {chore.title}
          </h4>

          {chore.description && (
            <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
              {chore.description}
            </p>
          )}

          {/* Routine Schedule Badge */}
          <div className="mt-3 flex items-center gap-1.5 text-xs text-teal-800 bg-teal-50 px-2.5 py-1 rounded-xl w-fit font-bold border border-teal-200/60">
            <Repeat className="w-3.5 h-3.5 text-teal-600" />
            <span>{formatRecurrence(chore)}</span>
          </div>
        </div>

        {/* Footer: Responsible Parent & Handover Button */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-teal-100 text-teal-800 text-[11px] font-extrabold flex items-center justify-center shrink-0">
              {assignee?.avatar || assignee?.name?.charAt(0) || 'U'}
            </div>
            <div className="text-xs font-bold text-slate-800 leading-tight">
              {assignee?.name}
            </div>
          </div>

          <div className="flex items-center gap-1">
            {/* 1-Click Swap button if more than 1 parent exists */}
            {otherParent && (
              <button
                onClick={() => onSwapAssignee(chore)}
                className="px-2 py-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-teal-700 hover:bg-teal-50 transition-colors flex items-center gap-1 border border-slate-200 cursor-pointer"
                title={`Swap to ${otherParent.name}`}
              >
                <ArrowLeftRight className="w-3 h-3" />
                <span>Swap</span>
              </button>
            )}

            {/* Edit */}
            <button
              onClick={() => onEditTask(chore)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Edit routine"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>

            {/* Delete */}
            <button
              onClick={() => onDeleteTask(chore.id)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
              title="Delete routine"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-teal-900 via-slate-900 to-indigo-950 rounded-3xl p-5 sm:p-6 text-white shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-teal-300 text-xs font-bold uppercase tracking-wider mb-2 border border-white/10">
              <Sparkles className="w-3.5 h-3.5" />
              Shared Responsibilities
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              Household Recurring Chores
            </h2>
          </div>

          {/* Partner Routine Summary Badges (Dynamic, only when parent members exist) */}
          {parentMembers.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 bg-white/10 p-2 rounded-2xl backdrop-blur-md border border-white/10">
              {parentMembers.map((parent, idx) => {
                const count = recurringChores.filter((t) => t.assignedTo === parent.id).length;
                return (
                  <React.Fragment key={parent.id}>
                    {idx > 0 && <div className="text-slate-400 font-bold text-xs">&</div>}
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-teal-500/20 border border-teal-400/30 text-white">
                      <span className="w-6 h-6 rounded-full bg-teal-500/40 text-teal-100 font-extrabold text-xs flex items-center justify-center">
                        {parent.avatar || parent.name.charAt(0)}
                      </span>
                      <div>
                        <div className="text-[10px] text-teal-200 font-bold">{parent.name}</div>
                        <div className="text-xs font-extrabold">{count} routines</div>
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* When NO members exist at all (Initial completely blank state) */}
      {members.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 sm:p-14 text-center border border-slate-200 shadow-xs">
          <div className="w-14 h-14 mx-auto mb-4 rounded-3xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-600">
            <Users className="w-7 h-7" />
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold text-slate-900">
            Welcome to your Family Space
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
            Your workspace is completely blank. Start by adding your family members (parents, children, pets) in Family Settings, then plan your shared recurring routines.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {onOpenSettings && (
              <button
                onClick={onOpenSettings}
                className="px-5 py-2.5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md shadow-teal-500/20 transition-all cursor-pointer flex items-center gap-2"
              >
                <UserPlus className="w-4 h-4" />
                Add Family Members
              </button>
            )}
            <button
              onClick={() => onAddTask({ isRecurring: true })}
              className="px-5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all cursor-pointer flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Create First Routine
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Filter and Action Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Assignee Filter */}
            {parentMembers.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider mr-1 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  Assignee:
                </span>

                <button
                  onClick={() => setSelectedAssignee('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    selectedAssignee === 'all'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  All ({recurringChores.length})
                </button>

                {parentMembers.map((parent) => {
                  const count = recurringChores.filter((t) => t.assignedTo === parent.id).length;
                  const isSelected = selectedAssignee === parent.id;
                  return (
                    <button
                      key={parent.id}
                      onClick={() => setSelectedAssignee(parent.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                        isSelected
                          ? 'bg-teal-600 text-white shadow-xs'
                          : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-slate-200 text-slate-800 text-[10px] font-extrabold flex items-center justify-center">
                        {parent.avatar || parent.name.charAt(0)}
                      </span>
                      <span>{parent.name}</span>
                      <span className="text-[10px] opacity-80">({count})</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Add Routine Button */}
            <button
              onClick={() => onAddTask({ isRecurring: true })}
              className="flex items-center justify-center gap-2 px-4 py-2 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-md shadow-teal-500/20 transition-all active:scale-95 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Routine
            </button>
          </div>

          {/* Category Filter Chips (Dynamic: Only show when categories exist) */}
          {categories.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat.icon && <span>{cat.icon}</span>}
                  <span>{cat.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Columns Layout: Dynamically rendered per parent */}
          {parentMembers.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center border border-slate-200">
              <p className="text-xs text-slate-500">
                No parent members designated yet. Configure parents in Family Settings to assign routines and balance dedication.
              </p>
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 ${
                parentMembers.length === 1 ? 'max-w-2xl mx-auto' : 'lg:grid-cols-2'
              } gap-6 items-start`}
            >
              {parentMembers
                .filter((parent) => selectedAssignee === 'all' || selectedAssignee === parent.id)
                .map((parent, pIndex) => {
                  const parentRoutines = filteredChores.filter((t) => t.assignedTo === parent.id);
                  const isTealTheme = pIndex % 2 === 0;

                  return (
                    <div key={parent.id} className="space-y-4">
                      <div
                        className={`p-4 rounded-3xl border flex items-center justify-between ${
                          isTealTheme
                            ? 'bg-teal-50/70 border-teal-200'
                            : 'bg-violet-50/70 border-violet-200'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-9 h-9 rounded-2xl text-white font-extrabold flex items-center justify-center text-sm shadow-xs ${
                              isTealTheme ? 'bg-teal-600' : 'bg-violet-600'
                            }`}
                          >
                            {parent.avatar || parent.name.charAt(0)}
                          </div>
                          <div>
                            <h3
                              className={`font-extrabold text-sm ${
                                isTealTheme ? 'text-teal-950' : 'text-violet-950'
                              }`}
                            >
                              {parent.name}
                            </h3>
                            <p
                              className={`text-xs ${
                                isTealTheme ? 'text-teal-700' : 'text-violet-700'
                              }`}
                            >
                              {parentRoutines.length} active routine
                              {parentRoutines.length !== 1 ? 's' : ''} •{' '}
                              {parentRoutines.filter((t) => t.priority === 'high').length} high dedication
                            </p>
                          </div>
                        </div>

                        <button
                          onClick={() => onAddTask({ isRecurring: true, assignedTo: parent.id })}
                          className={`p-1.5 rounded-xl bg-white border hover:bg-slate-50 transition-colors cursor-pointer ${
                            isTealTheme
                              ? 'text-teal-700 border-teal-200'
                              : 'text-violet-700 border-violet-200'
                          }`}
                          title={`Add routine for ${parent.name}`}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>

                      {parentRoutines.length === 0 ? (
                        <div className="bg-white rounded-3xl p-8 text-center border border-slate-200">
                          <p className="text-xs text-slate-400">
                            No routines assigned to {parent.name} yet.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {parentRoutines.map((chore) => renderRoutineCard(chore, parent))}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
