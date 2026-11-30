import React, { useState } from 'react';
import { X, UserPlus, Mail, Shield, Check, Trash2, Copy, Link, Crown } from 'lucide-react';
import { auth } from '../firebase';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  invitedEmails: string[];
  ownerEmail?: string;
  onInviteEmail: (email: string) => void;
  onRemoveEmail: (email: string) => void;
  familyId: string;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  invitedEmails,
  ownerEmail,
  onInviteEmail,
  onRemoveEmail,
  familyId,
}) => {
  const [newEmail, setNewEmail] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const currentUrl =
    window.location.origin + window.location.pathname + `?familyId=${encodeURIComponent(familyId)}`;

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newEmail.trim().toLowerCase();
    if (!clean || !clean.includes('@')) return;
    onInviteEmail(clean);
    setNewEmail('');
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const currentUserEmail = auth.currentUser?.email;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-teal-600" />
            <h3 className="font-extrabold text-base text-slate-800">
              Share Family Workspace
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          <p className="text-xs text-slate-500 leading-relaxed">
            Invite your partner or co-parent to collaborate on chores, the shared calendar, and notes in real time—just like Google Drive or Google Calendar.
          </p>

          {/* Add email invite form */}
          <form onSubmit={handleInvite} className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Add Collaborator by Email
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="e.g. partner@gmail.com"
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 bg-white focus:outline-hidden focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs whitespace-nowrap"
              >
                Invite
              </button>
            </div>
          </form>

          {/* Collaborator List */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              People with access
            </label>

            <div className="space-y-1.5 rounded-2xl border border-slate-200 p-2 bg-slate-50/60 max-h-44 overflow-y-auto">
              {/* Workspace Owner */}
              <div className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-100 text-xs">
                <div className="flex items-center gap-2 truncate">
                  <div className="w-7 h-7 rounded-full bg-teal-100 text-teal-800 font-bold flex items-center justify-center">
                    <Crown className="w-3.5 h-3.5 text-teal-700" />
                  </div>
                  <div className="truncate">
                    <div className="font-bold text-slate-800 truncate">
                      {ownerEmail || currentUserEmail || 'Workspace Owner'}
                    </div>
                    <span className="text-[10px] text-teal-700 font-semibold">Owner</span>
                  </div>
                </div>
              </div>

              {/* Invited Collaborators */}
              {invitedEmails.map((email) => (
                <div
                  key={email}
                  className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-100 text-xs"
                >
                  <div className="flex items-center gap-2 truncate">
                    <div className="w-7 h-7 rounded-full bg-violet-100 text-violet-800 font-bold flex items-center justify-center">
                      <Mail className="w-3.5 h-3.5 text-violet-700" />
                    </div>
                    <div className="truncate">
                      <div className="font-bold text-slate-800 truncate">{email}</div>
                      <span className="text-[10px] text-slate-400">Editor • Can view & edit</span>
                    </div>
                  </div>

                  <button
                    onClick={() => onRemoveEmail(email)}
                    className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    title="Remove access"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}

              {invitedEmails.length === 0 && (
                <div className="text-center py-2 text-xs text-slate-400">
                  No additional partners invited yet. Add your partner above.
                </div>
              )}
            </div>
          </div>

          {/* Direct Workspace Link */}
          <div className="pt-2 border-t border-slate-100 space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Direct Workspace Link
              </label>
              <button
                onClick={handleCopyLink}
                className="text-xs font-bold text-teal-600 hover:text-teal-800 flex items-center gap-1"
              >
                {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                {copied ? 'Copied!' : 'Copy Link'}
              </button>
            </div>
            <input
              type="text"
              readOnly
              value={currentUrl}
              className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-[11px] font-mono text-slate-600 truncate"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
