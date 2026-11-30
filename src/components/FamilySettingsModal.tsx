import React, { useState } from 'react';
import {
  X,
  Users,
  Tag,
  Trash2,
  Check,
  Settings,
  Lock,
  LogIn,
  Loader2,
  AlertCircle,
  Plus,
} from 'lucide-react';
import { FamilyMember, FamilyCategory, MemberRole } from '../types';
import { stripEmojis } from '../utils/sanitize';

interface FamilySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: FamilyMember[];
  categories: FamilyCategory[];
  familyName: string;
  onSaveSettings: (settings: {
    name: string;
    members: FamilyMember[];
    categories: FamilyCategory[];
  }) => Promise<boolean>;
  currentUser?: any;
  onLoginRequest?: () => Promise<void>;
  // Optional backward-compatibility props
  onSaveMembers?: (updated: FamilyMember[]) => void;
  onSaveCategories?: (updated: FamilyCategory[]) => void;
  onUpdateFamilyName?: (name: string) => void;
}

export const FamilySettingsModal: React.FC<FamilySettingsModalProps> = ({
  isOpen,
  onClose,
  members,
  categories,
  familyName,
  onSaveSettings,
  currentUser,
  onLoginRequest,
  onSaveMembers,
  onSaveCategories,
  onUpdateFamilyName,
}) => {
  const [activeTab, setActiveTab] = useState<'members' | 'categories'>('members');
  const [localMembers, setLocalMembers] = useState<FamilyMember[]>(members);
  const [localCategories, setLocalCategories] = useState<FamilyCategory[]>(categories);
  const [localName, setLocalName] = useState(familyName);

  // New member form
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberAvatar, setNewMemberAvatar] = useState('P');
  const [newMemberRole, setNewMemberRole] = useState<MemberRole>('parent');

  // New category form
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('');

  // Saving state & feedback
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Keep local state in sync when modal opens or parent data updates
  React.useEffect(() => {
    if (isOpen) {
      setLocalMembers(members);
      setLocalCategories(categories);
      setLocalName(familyName);
      setSaveError(null);
    }
  }, [members, categories, familyName, isOpen]);

  if (!isOpen) return null;

  // Member edits
  const handleMemberNameChange = (id: string, name: string) => {
    setLocalMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, name: stripEmojis(name) } : m))
    );
  };

  const handleMemberAvatarChange = (id: string, avatar: string) => {
    setLocalMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, avatar: stripEmojis(avatar).slice(0, 3) } : m))
    );
  };

  const handleMemberRoleChange = (id: string, role: MemberRole) => {
    setLocalMembers((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              role,
              badge: role === 'parent' ? 'Parent' : role === 'child' ? 'Child' : 'Pet',
              isPartner: role === 'parent',
              color: role === 'parent' ? '#0d9488' : role === 'child' ? '#d97706' : '#7c3aed',
              bgLight:
                role === 'parent'
                  ? 'bg-teal-50 text-teal-800 border-teal-200'
                  : role === 'child'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-purple-50 text-purple-800 border-purple-200',
            }
          : m
      )
    );
  };

  const handleDeleteMember = (memberId: string) => {
    setLocalMembers((prev) => prev.filter((m) => m.id !== memberId));
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = stripEmojis(newMemberName).trim();
    if (!cleanName) return;

    const isParent = newMemberRole === 'parent';
    const cleanAvatar =
      stripEmojis(newMemberAvatar).trim() ||
      (isParent ? 'P' : newMemberRole === 'child' ? 'C' : 'Pet');

    const newMember: FamilyMember = {
      id: `member_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      name: cleanName,
      role: newMemberRole,
      avatar: cleanAvatar.slice(0, 3),
      color: isParent ? '#0d9488' : newMemberRole === 'child' ? '#d97706' : '#7c3aed',
      bgLight: isParent
        ? 'bg-teal-50 text-teal-800 border-teal-200'
        : newMemberRole === 'child'
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-purple-50 text-purple-800 border-purple-200',
      badge: isParent ? 'Parent' : newMemberRole === 'child' ? 'Child' : 'Pet',
      isPartner: isParent,
    };

    setLocalMembers((prev) => [...prev, newMember]);
    setNewMemberName('');
    setNewMemberAvatar(newMemberRole === 'child' ? 'C' : newMemberRole === 'pet' ? 'Pet' : 'P');
    setSaveError(null);
  };

  // Category edits
  const handleCategoryNameChange = (id: string, name: string) => {
    setLocalCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, name: stripEmojis(name) } : c))
    );
  };

  const handleCategoryIconChange = (id: string, icon: string) => {
    setLocalCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, icon: stripEmojis(icon) } : c))
    );
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = stripEmojis(newCatName).trim();
    if (!cleanName) return;

    const newCategory: FamilyCategory = {
      id: `cat_custom_${Date.now()}`,
      name: cleanName,
      icon: stripEmojis(newCatIcon).trim(),
      type: 'custom',
      color: '#475569',
      bgLight: 'bg-slate-50 text-slate-800 border-slate-200',
    };

    setLocalCategories((prev) => [...prev, newCategory]);
    setNewCatName('');
    setNewCatIcon('');
    setSaveError(null);
  };

  const handleDeleteCategory = (catId: string) => {
    setLocalCategories((prev) => prev.filter((c) => c.id !== catId));
  };

  // Unified save action ensuring no race condition
  const handleSaveAll = async () => {
    let membersToSave = [...localMembers];

    // If the user typed a name into the input but forgot to click "+ Add" before clicking Save
    const pendingName = stripEmojis(newMemberName).trim();
    if (pendingName) {
      const isParent = newMemberRole === 'parent';
      const cleanAvatar =
        stripEmojis(newMemberAvatar).trim() ||
        (isParent ? 'P' : newMemberRole === 'child' ? 'C' : 'Pet');

      const autoMember: FamilyMember = {
        id: `member_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        name: pendingName,
        role: newMemberRole,
        avatar: cleanAvatar.slice(0, 3),
        color: isParent ? '#0d9488' : newMemberRole === 'child' ? '#d97706' : '#7c3aed',
        bgLight: isParent
          ? 'bg-teal-50 text-teal-800 border-teal-200'
          : newMemberRole === 'child'
          ? 'bg-amber-50 text-amber-800 border-amber-200'
          : 'bg-purple-50 text-purple-800 border-purple-200',
        badge: isParent ? 'Parent' : newMemberRole === 'child' ? 'Child' : 'Pet',
        isPartner: isParent,
      };
      membersToSave.push(autoMember);
      setLocalMembers(membersToSave);
      setNewMemberName('');
    }

    // If unauthenticated, request sign in before discarding or closing
    if (!currentUser && onLoginRequest) {
      try {
        await onLoginRequest();
      } catch (err) {
        console.warn('Sign-in cancelled:', err);
        setSaveError('Please complete Google sign-in to save family settings.');
        return;
      }
    }

    const cleanedMembers = membersToSave.map((m) => ({
      ...m,
      name: stripEmojis(m.name),
      avatar: stripEmojis(m.avatar).slice(0, 3) || m.name.charAt(0).toUpperCase() || 'U',
    }));

    const cleanedCategories = localCategories.map((c) => ({
      ...c,
      name: stripEmojis(c.name),
      icon: stripEmojis(c.icon),
    }));

    setIsSaving(true);
    setSaveError(null);

    try {
      if (onSaveSettings) {
        const success = await onSaveSettings({
          name: localName.trim() || familyName,
          members: cleanedMembers,
          categories: cleanedCategories,
        });

        if (success) {
          onClose();
        } else {
          setSaveError('Could not save settings. Please ensure you are signed in.');
        }
      } else {
        // Fallback for individual handlers
        if (onSaveMembers) onSaveMembers(cleanedMembers);
        if (onSaveCategories) onSaveCategories(cleanedCategories);
        if (onUpdateFamilyName && localName.trim() && localName !== familyName) {
          onUpdateFamilyName(localName.trim());
        }
        onClose();
      }
    } catch (err: any) {
      console.error('Save settings failed:', err);
      setSaveError(err?.message || 'Failed to save settings. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-teal-600" />
            <h3 className="font-extrabold text-base text-slate-800">
              Family & Categories Settings
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Auth notice banner when user is not logged in */}
        {!currentUser && (
          <div className="mx-6 mt-4 p-3 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-amber-900 text-xs">
              <Lock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>You must sign in with Google to save changes to the cloud.</span>
            </div>
            {onLoginRequest && (
              <button
                type="button"
                onClick={onLoginRequest}
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 cursor-pointer shadow-xs flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        )}

        {/* Error notification banner */}
        {saveError && (
          <div className="mx-6 mt-4 p-3 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-2 text-red-800 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {/* Tab Switcher */}
        <div className="px-6 pt-4 border-b border-slate-100 flex gap-4">
          <button
            onClick={() => setActiveTab('members')}
            className={`pb-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'members'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Family Members ({localMembers.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('categories')}
            className={`pb-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'categories'
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Tag className="w-4 h-4" />
            <span>Categories ({localCategories.length})</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-6 max-h-[65vh] overflow-y-auto space-y-5">
          {activeTab === 'members' ? (
            <div className="space-y-4">
              
              {/* Family Workspace Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Family Workspace Name
                </label>
                <input
                  type="text"
                  value={localName}
                  onChange={(e) => setLocalName(e.target.value)}
                  placeholder="Family Workspace"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                />
              </div>

              {/* Add New Member Form */}
              <form onSubmit={handleAddMember} className="p-3.5 rounded-2xl border border-teal-200 bg-teal-50/50 space-y-2">
                <label className="block text-xs font-bold text-teal-950 uppercase tracking-wider">
                  Add Family Member
                </label>
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <input
                    type="text"
                    value={newMemberAvatar}
                    onChange={(e) => setNewMemberAvatar(e.target.value)}
                    className="w-10 h-9 text-xs font-bold text-center rounded-xl border border-slate-200 bg-white uppercase"
                    placeholder="P"
                    title="Avatar initial (1-3 letters)"
                  />
                  <input
                    type="text"
                    required
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    placeholder="Member name (e.g. Dani, Laura, Lucas, Bruno...)"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                  />
                  <select
                    value={newMemberRole}
                    onChange={(e) => {
                      const r = e.target.value as MemberRole;
                      setNewMemberRole(r);
                      setNewMemberAvatar(r === 'parent' ? 'P' : r === 'child' ? 'C' : 'Pet');
                    }}
                    className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 cursor-pointer"
                  >
                    <option value="parent">Parent (Chores partner)</option>
                    <option value="child">Child (Kid)</option>
                    <option value="pet">Pet (Dog/Cat)</option>
                  </select>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs whitespace-nowrap cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </form>

              {/* Members List with Edit & Delete */}
              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Active Members ({localMembers.length})
                </label>

                {localMembers.length === 0 ? (
                  <div className="p-6 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50">
                    <p className="text-xs text-slate-400">
                      No family members added yet. Type a name above and click "Add" to include parents, children, or pets.
                    </p>
                  </div>
                ) : (
                  localMembers.map((member) => (
                    <div
                      key={member.id}
                      className="p-3 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3 shadow-2xs"
                    >
                      <div className="flex items-center gap-2.5 flex-1">
                        <input
                          type="text"
                          value={member.avatar}
                          onChange={(e) => handleMemberAvatarChange(member.id, e.target.value)}
                          className="w-10 h-10 text-sm font-extrabold text-center rounded-xl bg-white border border-slate-200 shadow-xs uppercase"
                          title="Change avatar initial"
                        />

                        <div className="flex-1">
                          <input
                            type="text"
                            value={member.name}
                            onChange={(e) => handleMemberNameChange(member.id, e.target.value)}
                            className="w-full px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-800 mb-1"
                          />
                          <div className="flex items-center gap-2">
                            <select
                              value={member.role}
                              onChange={(e) => handleMemberRoleChange(member.id, e.target.value as MemberRole)}
                              className="text-[10px] font-bold px-2 py-0.5 rounded-md border border-slate-200 bg-white text-slate-600 cursor-pointer"
                            >
                              <option value="parent">Parent</option>
                              <option value="child">Child</option>
                              <option value="pet">Pet</option>
                            </select>
                            {member.isPartner && (
                              <span className="text-[10px] text-teal-700 font-bold bg-teal-50 px-1.5 py-0.5 rounded-md border border-teal-200/50">
                                Chore Partner
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDeleteMember(member.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        title="Delete member"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Add New Category */}
              <form onSubmit={handleAddCategory} className="p-3.5 rounded-2xl border border-teal-200 bg-teal-50/50 space-y-2">
                <label className="block text-xs font-bold text-teal-950 uppercase tracking-wider">
                  Create Custom Category
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newCatIcon}
                    onChange={(e) => setNewCatIcon(e.target.value)}
                    placeholder="Tag"
                    className="w-16 px-2.5 py-2 text-xs font-bold text-center rounded-xl border border-slate-200 bg-white"
                  />
                  <input
                    type="text"
                    required
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="Category name (e.g. Kitchen, Garden, Kids, Health...)"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              </form>

              {/* Categories List */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Categories ({localCategories.length})
                </label>

                {localCategories.length === 0 ? (
                  <div className="p-6 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50">
                    <p className="text-xs text-slate-400">
                      No categories yet. Create categories above to organize your chores and notes.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {localCategories.map((cat) => (
                      <div
                        key={cat.id}
                        className="p-2.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between gap-2 shadow-2xs"
                      >
                        <div className="flex items-center gap-2 flex-1">
                          <input
                            type="text"
                            value={cat.icon || ''}
                            onChange={(e) => handleCategoryIconChange(cat.id, e.target.value)}
                            className="w-8 h-8 text-center text-xs font-bold rounded-lg border border-slate-200 bg-slate-50"
                            placeholder="Tag"
                          />
                          <input
                            type="text"
                            value={cat.name}
                            onChange={(e) => handleCategoryNameChange(cat.id, e.target.value)}
                            className="flex-1 px-2 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-800"
                          />
                        </div>

                        <button
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete category"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="text-xs text-slate-500 font-medium">
            {localMembers.length} member{localMembers.length !== 1 ? 's' : ''} configured
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSaveAll}
              disabled={isSaving}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md shadow-teal-500/20 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-98"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
