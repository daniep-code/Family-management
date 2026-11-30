/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { TaskBoard } from './components/TaskBoard';
import { TaskModal } from './components/TaskModal';
import { CalendarView } from './components/CalendarView';
import { BalanceCharts } from './components/BalanceCharts';
import { NotesBoard } from './components/NotesBoard';
import { ShareModal } from './components/ShareModal';
import { FamilySettingsModal } from './components/FamilySettingsModal';
import { Lock, LogIn, X } from 'lucide-react';

import {
  UnifiedTask,
  FamilyNote,
  FamilyMember,
  FamilyCategory,
} from './types';
import {
  getActiveFamilyId,
  resolveUserActiveFamily,
  subscribeToFamilyConfig,
  subscribeToTasks,
  subscribeToNotes,
  saveFamilyConfig,
  saveTask,
  deleteTask,
  toggleTaskCompleteDate,
  saveNote,
  deleteNote,
  manualSyncFamily,
} from './services/familyService';
import { testConnection, auth, loginWithGoogle } from './firebase';
import { LoginGate } from './components/LoginGate';

export default function App() {
  const [familyId, setFamilyId] = useState<string>(() => getActiveFamilyId());

  const [currentUser, setCurrentUser] = useState(auth.currentUser);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  // App starts with completely blank state
  const [familyName, setFamilyName] = useState('Family Workspace');
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [categories, setCategories] = useState<FamilyCategory[]>([]);
  const [invitedEmails, setInvitedEmails] = useState<string[]>([]);
  const [ownerEmail, setOwnerEmail] = useState<string>('');

  const [tasks, setTasks] = useState<UnifiedTask[]>([]);
  const [notes, setNotes] = useState<FamilyNote[]>([]);

  const [activeTab, setActiveTab] = useState<'chores' | 'calendar' | 'charts' | 'notes'>('chores');

  // Modals state
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<UnifiedTask | null>(null);
  const [taskPreset, setTaskPreset] = useState<Partial<UnifiedTask> | null>(null);

  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  // Real-time Cloud Synchronization status & manual sync
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncState, setSyncState] = useState<'synced' | 'syncing' | 'error'>('synced');
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(() => new Date());

  // Auth gate modal state in English
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authPromptMessage, setAuthPromptMessage] = useState<string>(
    'Please sign in with your Google account to add or edit family members, routines, calendar events, and notes.'
  );

  // Track auth state & dynamically synchronize active family across devices
  useEffect(() => {
    let isMounted = true;
    const unsubAuth = auth.onAuthStateChanged(async (user) => {
      setCurrentUser(user);
      if (user) {
        try {
          const resolvedFam = await resolveUserActiveFamily(user);
          if (isMounted && resolvedFam) {
            setFamilyId((prev) => (prev !== resolvedFam ? resolvedFam : prev));
          }
        } catch (err) {
          console.warn('Error resolving user family workspace:', err);
        }
      }
      if (isMounted) {
        setIsAuthLoading(false);
      }
    });
    return () => {
      isMounted = false;
      unsubAuth();
    };
  }, []);

  // Connection test on boot (Read-only, no cloud writes)
  useEffect(() => {
    testConnection().catch(console.warn);
  }, []);

  // Subscribe to real-time collections for active familyId ONLY when authenticated
  useEffect(() => {
    if (!currentUser) {
      setFamilyName('Family Workspace');
      setMembers([]);
      setCategories([]);
      setTasks([]);
      setNotes([]);
      setInvitedEmails([]);
      setOwnerEmail('');
      return;
    }

    setSyncState('syncing');

    const unsubConfig = subscribeToFamilyConfig(
      familyId,
      (cfg) => {
        if (cfg.name) setFamilyName(cfg.name);
        setMembers(cfg.members || []);
        setCategories(cfg.categories || []);
        if (cfg.invitedEmails) setInvitedEmails(cfg.invitedEmails);
        if (cfg.ownerEmail) setOwnerEmail(cfg.ownerEmail);
        setSyncState('synced');
        setLastSyncedAt(new Date());
      },
      () => setSyncState('error')
    );

    const unsubTasks = subscribeToTasks(
      familyId,
      (tList) => {
        setTasks(tList);
        setSyncState('synced');
        setLastSyncedAt(new Date());
      },
      () => setSyncState('error')
    );

    const unsubNotes = subscribeToNotes(
      familyId,
      (nList) => {
        setNotes(nList);
        setSyncState('synced');
        setLastSyncedAt(new Date());
      },
      () => setSyncState('error')
    );

    return () => {
      unsubConfig();
      unsubTasks();
      unsubNotes();
    };
  }, [familyId, currentUser]);

  // Manual on-demand Cloud Synchronization
  const handleManualSync = async () => {
    if (!currentUser) return;
    setIsSyncing(true);
    setSyncState('syncing');
    try {
      const result = await manualSyncFamily(familyId);
      if (result.config) {
        if (result.config.name) setFamilyName(result.config.name);
        setMembers(result.config.members || []);
        setCategories(result.config.categories || []);
        if (result.config.invitedEmails) setInvitedEmails(result.config.invitedEmails);
        if (result.config.ownerEmail) setOwnerEmail(result.config.ownerEmail);
      }
      setTasks(result.tasks);
      setNotes(result.notes);
      setSyncState('synced');
      setLastSyncedAt(new Date());
    } catch (err) {
      console.error('Manual sync failed:', err);
      setSyncState('error');
    } finally {
      setIsSyncing(false);
    }
  };

  // Auth Gate check helper: Returns true if user is logged in, or shows prompt modal if not
  const requireAuth = (actionDescription?: string): boolean => {
    if (!auth.currentUser) {
      setAuthPromptMessage(
        actionDescription ||
          'Please sign in with your Google account to add or edit family members, routines, calendar events, and notes.'
      );
      setIsAuthModalOpen(true);
      return false;
    }
    return true;
  };

  const handleLoginFromModal = async () => {
    try {
      await loginWithGoogle();
      setIsAuthModalOpen(false);
    } catch (err) {
      console.error('Login error:', err);
    }
  };

  // Family settings update (Atomic & Unified to prevent race conditions)
  const handleSaveFamilySettings = async (settings: {
    name: string;
    members: FamilyMember[];
    categories: FamilyCategory[];
  }): Promise<boolean> => {
    if (!requireAuth('Please sign in to save family settings and members.')) {
      return false;
    }
    const updatedName = settings.name.trim() || familyName;
    setFamilyName(updatedName);
    setMembers(settings.members);
    setCategories(settings.categories);
    setIsSyncing(true);
    try {
      await saveFamilyConfig({
        id: familyId,
        name: updatedName,
        members: settings.members,
        categories: settings.categories,
        invitedEmails,
        ownerEmail: ownerEmail || auth.currentUser?.email || '',
        updatedAt: new Date().toISOString(),
      });
      return true;
    } catch (err) {
      console.error('Save family config error:', err);
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  const handleUpdateFamilyName = async (name: string) => {
    return handleSaveFamilySettings({
      name,
      members,
      categories,
    });
  };

  const handleSaveMembers = async (updatedMembers: FamilyMember[]) => {
    return handleSaveFamilySettings({
      name: familyName,
      members: updatedMembers,
      categories,
    });
  };

  const handleSaveCategories = async (updatedCategories: FamilyCategory[]) => {
    return handleSaveFamilySettings({
      name: familyName,
      members,
      categories: updatedCategories,
    });
  };

  const handleInviteEmail = async (email: string) => {
    if (!requireAuth('Please sign in to invite members.')) return;
    if (invitedEmails.includes(email)) return;
    const updated = [...invitedEmails, email];
    setInvitedEmails(updated);
    setIsSyncing(true);
    try {
      await saveFamilyConfig({
        id: familyId,
        name: familyName,
        members,
        categories,
        invitedEmails: updated,
        ownerEmail: ownerEmail || auth.currentUser?.email || '',
        updatedAt: new Date().toISOString(),
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleRemoveEmail = async (email: string) => {
    if (!requireAuth('Please sign in to manage workspace members.')) return;
    const updated = invitedEmails.filter((e) => e !== email);
    setInvitedEmails(updated);
    setIsSyncing(true);
    try {
      await saveFamilyConfig({
        id: familyId,
        name: familyName,
        members,
        categories,
        invitedEmails: updated,
        ownerEmail: ownerEmail || auth.currentUser?.email || '',
        updatedAt: new Date().toISOString(),
      });
    } finally {
      setIsSyncing(false);
    }
  };

  // Task & Routine actions (Requires authentication)
  const handleToggleTaskDate = async (task: UnifiedTask, dateStr: string) => {
    if (!requireAuth('Please sign in to mark tasks or routines as completed.')) return;

    let updated: UnifiedTask;
    if (!task.isRecurring) {
      const isNowCompleted = !task.completed;
      updated = {
        ...task,
        completed: isNowCompleted,
        completedBy: isNowCompleted ? auth.currentUser?.email || task.assignedTo : undefined,
        completedAt: isNowCompleted ? new Date().toISOString() : undefined,
      };
    } else {
      const currentDates = task.completedDates || [];
      const isDoneOnDate = currentDates.includes(dateStr);
      const updatedDates = isDoneOnDate
        ? currentDates.filter((d) => d !== dateStr)
        : [...currentDates, dateStr];
      updated = {
        ...task,
        completedDates: updatedDates,
      };
    }

    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    setIsSyncing(true);
    try {
      await toggleTaskCompleteDate(task, dateStr, auth.currentUser?.email || task.assignedTo);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleOpenAddTask = (preset?: Partial<UnifiedTask>) => {
    if (!requireAuth('Please sign in to create a task or routine.')) return;
    setTaskToEdit(null);
    setTaskPreset(preset || null);
    setIsTaskModalOpen(true);
  };

  const handleOpenEditTask = (task: UnifiedTask) => {
    if (!requireAuth('Please sign in to edit tasks or routines.')) return;
    setTaskPreset(null);
    setTaskToEdit(task);
    setIsTaskModalOpen(true);
  };

  const handleSaveTask = async (task: UnifiedTask) => {
    if (!requireAuth('Please sign in to save tasks or routines.')) return;
    const taskWithFamily: UnifiedTask = {
      ...task,
      familyId,
    };
    setIsSyncing(true);
    setSyncState('syncing');
    try {
      await saveTask(taskWithFamily);
      setTasks((prev) => {
        const exists = prev.some((t) => t.id === taskWithFamily.id);
        if (exists) return prev.map((t) => (t.id === taskWithFamily.id ? taskWithFamily : t));
        return [taskWithFamily, ...prev];
      });
      setSyncState('synced');
      setLastSyncedAt(new Date());
    } catch (err) {
      console.error('Save task error:', err);
      setSyncState('error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!requireAuth('Please sign in to delete tasks or routines.')) return;
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    setIsSyncing(true);
    setSyncState('syncing');
    try {
      await deleteTask(familyId, taskId);
      setSyncState('synced');
      setLastSyncedAt(new Date());
    } catch (err) {
      console.error('Delete task error:', err);
      setSyncState('error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSwapAssignee = async (task: UnifiedTask) => {
    if (!requireAuth('Please sign in to reassign routines.')) return;
    const parents = members.filter((m) => m.isPartner || m.role === 'parent');
    if (parents.length === 0) return;

    const currentIndex = parents.findIndex((p) => p.id === task.assignedTo);
    let nextAssignee = parents[0].id;
    if (currentIndex !== -1 && parents.length > 1) {
      nextAssignee = parents[(currentIndex + 1) % parents.length].id;
    } else if (parents.length > 1) {
      nextAssignee = parents[1].id;
    }

    const updated = { ...task, assignedTo: nextAssignee, familyId };
    setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    setIsSyncing(true);
    setSyncState('syncing');
    try {
      await saveTask(updated);
      setSyncState('synced');
      setLastSyncedAt(new Date());
    } catch (err) {
      console.error('Swap assignee error:', err);
      setSyncState('error');
    } finally {
      setIsSyncing(false);
    }
  };

  // Note actions (Requires authentication)
  const handleSaveNote = async (note: FamilyNote) => {
    if (!requireAuth('Please sign in to create or edit notes.')) return;
    const noteWithFamily: FamilyNote = {
      ...note,
      familyId,
    };
    setIsSyncing(true);
    setSyncState('syncing');
    try {
      await saveNote(noteWithFamily);
      setNotes((prev) => {
        const exists = prev.some((n) => n.id === noteWithFamily.id);
        if (exists) return prev.map((n) => (n.id === noteWithFamily.id ? noteWithFamily : n));
        return [noteWithFamily, ...prev];
      });
      setSyncState('synced');
      setLastSyncedAt(new Date());
    } catch (err) {
      console.error('Save note error:', err);
      setSyncState('error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!requireAuth('Please sign in to delete notes.')) return;
    setNotes((prev) => prev.filter((n) => n.id !== noteId));
    setIsSyncing(true);
    setSyncState('syncing');
    try {
      await deleteNote(familyId, noteId);
      setSyncState('synced');
      setLastSyncedAt(new Date());
    } catch (err) {
      console.error('Delete note error:', err);
      setSyncState('error');
    } finally {
      setIsSyncing(false);
    }
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 md:pb-12">
      {/* Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSharing={() => {
          if (!requireAuth('Please sign in to share this family space.')) return;
          setIsShareOpen(true);
        }}
        onOpenSettings={() => {
          if (!requireAuth('Please sign in to access family settings.')) return;
          setIsSettingsOpen(true);
        }}
        isSyncing={isSyncing}
        syncState={syncState}
        lastSyncedAt={lastSyncedAt}
        onManualSync={handleManualSync}
      />

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {!currentUser ? (
          <LoginGate
            onSignIn={handleLoginFromModal}
            isInvited={
              typeof window !== 'undefined' &&
              Boolean(new URLSearchParams(window.location.search).get('familyId'))
            }
          />
        ) : (
          <>
            {activeTab === 'chores' && (
              <TaskBoard
                tasks={tasks}
                members={members}
                categories={categories}
                onAddTask={handleOpenAddTask}
                onEditTask={handleOpenEditTask}
                onDeleteTask={handleDeleteTask}
                onSwapAssignee={handleSwapAssignee}
                onOpenSettings={() => {
                  if (!requireAuth('Please sign in to access family settings.')) return;
                  setIsSettingsOpen(true);
                }}
              />
            )}

            {activeTab === 'calendar' && (
              <CalendarView
                tasks={tasks}
                members={members}
                categories={categories}
                onAddTask={(dateStr) =>
                  handleOpenAddTask({ isRecurring: false, date: dateStr })
                }
                onEditTask={handleOpenEditTask}
                onDeleteTask={handleDeleteTask}
                onToggleComplete={handleToggleTaskDate}
              />
            )}

            {activeTab === 'charts' && (
              <BalanceCharts
                tasks={tasks}
                members={members}
                categories={categories}
              />
            )}

            {activeTab === 'notes' && (
              <NotesBoard
                notes={notes}
                categories={categories}
                onSaveNote={handleSaveNote}
                onDeleteNote={handleDeleteNote}
                familyId={familyId}
              />
            )}
          </>
        )}
      </main>

      {/* Modals */}
      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSave={handleSaveTask}
        taskToEdit={taskToEdit}
        presetData={taskPreset}
        members={members}
        categories={categories}
        familyId={familyId}
      />

      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        invitedEmails={invitedEmails}
        ownerEmail={ownerEmail}
        onInviteEmail={handleInviteEmail}
        onRemoveEmail={handleRemoveEmail}
        familyId={familyId}
      />

      <FamilySettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        members={members}
        categories={categories}
        familyName={familyName}
        onSaveSettings={handleSaveFamilySettings}
        currentUser={currentUser}
        onLoginRequest={handleLoginFromModal}
        onSaveMembers={handleSaveMembers}
        onSaveCategories={handleSaveCategories}
        onUpdateFamilyName={handleUpdateFamilyName}
      />

      {/* Authentication Prompt Modal (in English) */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden p-6 text-center space-y-4">
            <button
              onClick={() => setIsAuthModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-14 h-14 mx-auto rounded-3xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
              <Lock className="w-7 h-7" />
            </div>

            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Sign In Required
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                {authPromptMessage}
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button
                onClick={handleLoginFromModal}
                className="w-full py-2.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-md shadow-indigo-500/20 cursor-pointer active:scale-98"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign In with Google</span>
              </button>

              <button
                onClick={() => setIsAuthModalOpen(false)}
                className="w-full py-2 px-4 rounded-2xl text-slate-600 hover:bg-slate-100 font-bold text-xs transition-colors cursor-pointer"
              >
                Continue in Read-Only Mode
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
