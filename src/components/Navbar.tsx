import React, { useState, useEffect } from 'react';
import {
  Repeat,
  Calendar,
  BarChart3,
  StickyNote,
  Cloud,
  UserPlus,
  Settings,
  LogIn,
  LogOut,
  User,
  Home,
  Menu,
  X,
  Share2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { auth, loginWithGoogle, logoutUser } from '../firebase';

export type SyncState = 'synced' | 'syncing' | 'error';

interface NavbarProps {
  activeTab: 'chores' | 'calendar' | 'charts' | 'notes';
  setActiveTab: (tab: 'chores' | 'calendar' | 'charts' | 'notes') => void;
  onOpenSharing: () => void;
  onOpenSettings: () => void;
  isSyncing?: boolean;
  syncState?: SyncState;
  lastSyncedAt?: Date | null;
  onManualSync?: () => Promise<void> | void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenSharing,
  onOpenSettings,
  isSyncing = false,
  syncState = 'synced',
  lastSyncedAt,
  onManualSync,
}) => {
  const [currentUser, setCurrentUser] = useState(auth.currentUser);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((user) => {
      setCurrentUser(user);
    });
    return () => unsub();
  }, []);

  const handleAuth = async () => {
    if (currentUser) {
      await logoutUser();
    } else {
      await loginWithGoogle();
    }
  };

  const formattedTime = lastSyncedAt
    ? lastSyncedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            
            {/* Logo Area & Clear Cloud Sync Status Pill */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-2xl bg-gradient-to-tr from-teal-500 via-emerald-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-teal-500/20">
                <Home className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-base sm:text-lg tracking-tight text-slate-900 leading-tight">
                  Tribu
                </span>
              </div>

              {/* High-visibility Cloud Sync Status & Manual Sync Button */}
              {currentUser && (
                <div className="ml-1 sm:ml-2">
                  {isSyncing || syncState === 'syncing' ? (
                    <button
                      disabled
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-[11px] font-bold shadow-xs cursor-wait"
                      title="Sincronizando cambios con la nube..."
                    >
                      <RefreshCw className="w-3.5 h-3.5 text-amber-600 animate-spin" />
                      <span className="hidden xs:inline sm:inline">Sync en proceso</span>
                    </button>
                  ) : syncState === 'error' ? (
                    <button
                      onClick={onManualSync}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 text-[11px] font-bold shadow-xs cursor-pointer transition-colors active:scale-95"
                      title="Hubo un error de sincronización. Pulsa para reintentar sincronizar ahora."
                    >
                      <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                      <span>Reintentar Sync</span>
                      <RefreshCw className="w-3 h-3 text-rose-600" />
                    </button>
                  ) : (
                    <button
                      onClick={onManualSync}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 text-emerald-800 text-[11px] font-bold shadow-xs cursor-pointer transition-all active:scale-95 group"
                      title={`Sincronizado con la nube ${formattedTime ? `(${formattedTime})` : ''}. Pulsa para forzar sincronización manual.`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="hidden sm:inline">Nube OK</span>
                      {formattedTime && (
                        <span className="text-[10px] text-emerald-600/80 hidden md:inline">
                          {formattedTime}
                        </span>
                      )}
                      <RefreshCw className="w-3 h-3 text-emerald-600 opacity-60 group-hover:opacity-100 group-hover:rotate-180 transition-all ml-0.5" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Desktop Center Navigation Tabs: Icons Only (Visible when logged in) */}
            {currentUser && (
              <nav className="hidden md:flex items-center gap-1 p-1 bg-slate-100 rounded-2xl">
                <button
                  onClick={() => setActiveTab('chores')}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                    activeTab === 'chores'
                      ? 'bg-white text-teal-600 shadow-xs font-bold'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                  title="Recurring Chores & Routines"
                >
                  <Repeat className="w-5 h-5 text-teal-600" />
                </button>

                <button
                  onClick={() => setActiveTab('calendar')}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                    activeTab === 'calendar'
                      ? 'bg-white text-indigo-600 shadow-xs font-bold'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                  title="Calendar & Schedule"
                >
                  <Calendar className="w-5 h-5 text-indigo-600" />
                </button>

                <button
                  onClick={() => setActiveTab('charts')}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                    activeTab === 'charts'
                      ? 'bg-white text-purple-600 shadow-xs font-bold'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                  title="Balance & Harmony"
                >
                  <BarChart3 className="w-5 h-5 text-purple-600" />
                </button>

                <button
                  onClick={() => setActiveTab('notes')}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                    activeTab === 'notes'
                      ? 'bg-white text-emerald-600 shadow-xs font-bold'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/60'
                  }`}
                  title="Family Notes"
                >
                  <StickyNote className="w-5 h-5 text-emerald-600" />
                </button>
              </nav>
            )}

            {/* Desktop Right Action Icons */}
            <div className="hidden md:flex items-center gap-2 shrink-0">
              {/* Share / Invite Collaborator */}
              <button
                onClick={onOpenSharing}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-all shadow-xs shrink-0 cursor-pointer"
                title="Share workspace with your partner"
              >
                <UserPlus className="w-4 h-4" />
                <span>Share</span>
              </button>

              {/* Family & Categories Settings */}
              <button
                onClick={onOpenSettings}
                className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors shadow-xs shrink-0 cursor-pointer"
                title="Family Members & Custom Categories"
              >
                <Settings className="w-4 h-4" />
              </button>

              {/* User Account Login Status */}
              <div className="pl-1 border-l border-slate-200 shrink-0">
                {currentUser ? (
                  <button
                    onClick={handleAuth}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors text-left shrink-0 cursor-pointer"
                    title="Click to sign out"
                  >
                    {currentUser.photoURL ? (
                      <img
                        src={currentUser.photoURL}
                        alt={currentUser.displayName || 'User'}
                        className="w-5 h-5 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <User className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                    )}
                    <span className="text-[11px] font-bold text-slate-700 max-w-[110px] truncate">
                      {currentUser.displayName || currentUser.email?.split('@')[0]}
                    </span>
                    <LogOut className="w-3 h-3 text-slate-400 shrink-0" />
                  </button>
                ) : (
                  <button
                    onClick={handleAuth}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 transition-colors shadow-xs shrink-0 cursor-pointer"
                    title="Sign in with your Google account"
                  >
                    <LogIn className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <span>Sign In</span>
                  </button>
                )}
              </div>
            </div>

            {/* Mobile Right Controls: Hamburger Menu Trigger */}
            <div className="flex md:hidden items-center gap-1.5 shrink-0">
              {currentUser ? (
                <button
                  onClick={() => setIsMenuOpen(true)}
                  className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 shadow-xs cursor-pointer active:scale-95 flex items-center justify-center"
                  title="Menu"
                  aria-label="Open menu"
                >
                  <Menu className="w-5 h-5 text-slate-700" />
                </button>
              ) : (
                <button
                  onClick={handleAuth}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shadow-xs cursor-pointer active:scale-95"
                  title="Sign in with your Google account"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>Sign In</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Bottom Navigation Bar: Only displayed when authenticated */}
        {currentUser && (
          <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2 flex justify-around shadow-lg">
            <button
              onClick={() => setActiveTab('chores')}
              className={`p-2 rounded-xl transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                activeTab === 'chores' ? 'bg-teal-50 text-teal-600 font-bold' : 'text-slate-400'
              }`}
              title="Routines"
            >
              <Repeat className="w-5 h-5" />
              <span className="text-[10px]">Chores</span>
            </button>

            <button
              onClick={() => setActiveTab('calendar')}
              className={`p-2 rounded-xl transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                activeTab === 'calendar' ? 'bg-indigo-50 text-indigo-600 font-bold' : 'text-slate-400'
              }`}
              title="Calendar"
            >
              <Calendar className="w-5 h-5" />
              <span className="text-[10px]">Calendar</span>
            </button>

            <button
              onClick={() => setActiveTab('charts')}
              className={`p-2 rounded-xl transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                activeTab === 'charts' ? 'bg-purple-50 text-purple-600 font-bold' : 'text-slate-400'
              }`}
              title="Harmony"
            >
              <BarChart3 className="w-5 h-5" />
              <span className="text-[10px]">Charts</span>
            </button>

            <button
              onClick={() => setActiveTab('notes')}
              className={`p-2 rounded-xl transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                activeTab === 'notes' ? 'bg-emerald-50 text-emerald-600 font-bold' : 'text-slate-400'
              }`}
              title="Notes"
            >
              <StickyNote className="w-5 h-5" />
              <span className="text-[10px]">Notes</span>
            </button>

            {/* Changed from Settings to Hamburger Menu icon */}
            <button
              onClick={() => setIsMenuOpen(true)}
              className={`p-2 rounded-xl transition-all cursor-pointer flex flex-col items-center gap-0.5 ${
                isMenuOpen ? 'bg-slate-100 text-teal-600 font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Menu"
            >
              <Menu className="w-5 h-5" />
              <span className="text-[10px]">Menu</span>
            </button>
          </div>
        )}
      </header>

      {/* Hamburger Options Menu (Bottom Sheet on Mobile, Centered Modal on larger screens) */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end sm:justify-center items-center p-0 sm:p-4">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
            onClick={() => setIsMenuOpen(false)}
          />

          {/* Menu Drawer */}
          <div className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl z-10 border border-slate-100 animate-in slide-in-from-bottom duration-200">
            {/* Top Drag Indicator for mobile */}
            <div className="w-12 h-1 bg-slate-200 rounded-full mx-auto mb-4 sm:hidden" />

            {/* Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 mb-3">
              <div className="flex items-center gap-3">
                {currentUser?.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={currentUser.displayName || 'User'}
                    className="w-10 h-10 rounded-full object-cover ring-2 ring-teal-500/20"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
                    <User className="w-5 h-5" />
                  </div>
                )}
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-slate-900 leading-tight">
                    {currentUser?.displayName || 'Family Account'}
                  </span>
                  <span className="text-xs text-slate-500 truncate max-w-[210px]">
                    {currentUser?.email || 'Logged in'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsMenuOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Menu Options: Share, Settings, Sign Out */}
            <div className="space-y-2 py-1">
              {/* Option 1: Share */}
              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  onOpenSharing();
                }}
                className="w-full flex items-center gap-3.5 p-3 rounded-2xl hover:bg-teal-50/70 border border-transparent hover:border-teal-100 text-slate-700 transition-all text-left cursor-pointer group"
              >
                <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-xs">
                  <Share2 className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-slate-900 group-hover:text-teal-900">
                    Share
                  </span>
                  <span className="text-xs text-slate-500">
                    Invite your partner or family member
                  </span>
                </div>
              </button>

              {/* Option 2: Sincronizar ahora (Manual Sync) */}
              <button
                onClick={async () => {
                  setIsMenuOpen(false);
                  if (onManualSync) await onManualSync();
                }}
                className="w-full flex items-center gap-3.5 p-3 rounded-2xl hover:bg-emerald-50/70 border border-transparent hover:border-emerald-100 text-slate-700 transition-all text-left cursor-pointer group"
              >
                <div
                  className={`w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-xs ${
                    isSyncing || syncState === 'syncing' ? 'animate-spin' : ''
                  }`}
                >
                  <RefreshCw className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-slate-900 group-hover:text-emerald-900">
                    Sincronizar ahora
                  </span>
                  <span className="text-xs text-slate-500">
                    {isSyncing || syncState === 'syncing'
                      ? 'Sincronizando con la nube...'
                      : formattedTime
                      ? `Último sync: ${formattedTime} • Pulsa para forzar`
                      : 'Forzar recarga y guardar en la nube'}
                  </span>
                </div>
              </button>

              {/* Option 3: Settings */}
              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  onOpenSettings();
                }}
                className="w-full flex items-center gap-3.5 p-3 rounded-2xl hover:bg-indigo-50/70 border border-transparent hover:border-indigo-100 text-slate-700 transition-all text-left cursor-pointer group"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-xs">
                  <Settings className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-slate-900 group-hover:text-indigo-900">
                    Settings
                  </span>
                  <span className="text-xs text-slate-500">
                    Manage family members and categories
                  </span>
                </div>
              </button>

              {/* Option 3: Sign Out */}
              <button
                onClick={async () => {
                  setIsMenuOpen(false);
                  await handleAuth();
                }}
                className="w-full flex items-center gap-3.5 p-3 rounded-2xl hover:bg-rose-50/70 border border-transparent hover:border-rose-100 text-slate-700 transition-all text-left cursor-pointer group mt-2 pt-3 border-t border-slate-100"
              >
                <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-xs">
                  <LogOut className="w-5 h-5" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-rose-600">
                    Sign Out
                  </span>
                  <span className="text-xs text-slate-500">
                    Disconnect from this Google account
                  </span>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

