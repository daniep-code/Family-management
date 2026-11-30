import React from 'react';
import {
  Lock,
  LogIn,
  ShieldCheck,
  Repeat,
  Calendar,
  BarChart3,
  StickyNote,
  Users,
} from 'lucide-react';

interface LoginGateProps {
  onSignIn: () => void;
  isInvited?: boolean;
}

export const LoginGate: React.FC<LoginGateProps> = ({ onSignIn, isInvited = false }) => {
  return (
    <div className="py-6 sm:py-12 px-4 max-w-4xl mx-auto space-y-8 animate-in fade-in duration-200">
      
      {/* Hero Welcome Card */}
      <div className="relative rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-teal-950 text-white p-6 sm:p-10 shadow-2xl border border-slate-800 overflow-hidden text-center">
        {/* Subtle background glow */}
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-teal-300 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-teal-400" />
            <span>Private Family Workspace</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white leading-tight">
            Welcome to Tribu
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-md mx-auto">
            {isInvited
              ? "You've been invited to join a private family workspace. Please sign in with your Google account to access shared routines and notes."
              : 'A secure, shared household space for routines, calendar events, chores, and notes. Sign in to view and manage your family workspace.'}
          </p>

          <div className="pt-3">
            <button
              onClick={onSignIn}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-sm shadow-lg shadow-indigo-600/30 transition-all cursor-pointer active:scale-98"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign in with Google</span>
            </button>
          </div>

          <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-medium">
            <Lock className="w-3.5 h-3.5 text-teal-400" />
            <span>Your family data is private and only visible after logging in.</span>
          </div>
        </div>
      </div>

      {/* Feature Highlights Grid (Informative, without leaking any private data) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-2">
          <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
            <Repeat className="w-4 h-4" />
          </div>
          <h3 className="font-extrabold text-xs text-slate-800">Recurring Chores</h3>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Distribute daily and weekly household chores fairly among chore partners.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-700">
            <Calendar className="w-4 h-4" />
          </div>
          <h3 className="font-extrabold text-xs text-slate-800">Family Calendar</h3>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Keep track of doctor visits, school events, and family commitments in one place.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-2">
          <div className="w-8 h-8 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-700">
            <BarChart3 className="w-4 h-4" />
          </div>
          <h3 className="font-extrabold text-xs text-slate-800">Balance & Harmony</h3>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Visual breakdown of household contributions and dedication points.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <StickyNote className="w-4 h-4" />
          </div>
          <h3 className="font-extrabold text-xs text-slate-800">Family Notes</h3>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Pin reminders, shopping lists, and quick family thoughts in real-time.
          </p>
        </div>
      </div>
    </div>
  );
};
