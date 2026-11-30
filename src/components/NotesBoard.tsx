import React, { useState } from 'react';
import {
  Pin,
  Plus,
  Trash2,
  Edit2,
  ChevronDown,
  ChevronUp,
  X,
  Check,
  FileText,
} from 'lucide-react';
import { FamilyNote, FamilyCategory } from '../types';
import { stripEmojis } from '../utils/sanitize';

interface NotesBoardProps {
  notes: FamilyNote[];
  categories: FamilyCategory[];
  onSaveNote: (note: FamilyNote) => void;
  onDeleteNote: (noteId: string) => void;
  familyId: string;
}

const COLOR_OPTIONS = [
  { class: 'bg-amber-50 border-amber-200 text-amber-950', label: 'Warm Amber' },
  { class: 'bg-emerald-50 border-emerald-200 text-emerald-950', label: 'Mint Green' },
  { class: 'bg-sky-50 border-sky-200 text-sky-950', label: 'Soft Sky' },
  { class: 'bg-rose-50 border-rose-200 text-rose-950', label: 'Soft Rose' },
  { class: 'bg-violet-50 border-violet-200 text-violet-950', label: 'Gentle Violet' },
];

export const NotesBoard: React.FC<NotesBoardProps> = ({
  notes,
  categories,
  onSaveNote,
  onDeleteNote,
  familyId,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  
  // Create / Edit modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [noteToEdit, setNoteToEdit] = useState<FamilyNote | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [selectedCatIds, setSelectedCatIds] = useState<string[]>([]);
  const [color, setColor] = useState(COLOR_OPTIONS[0].class);
  const [pinned, setPinned] = useState(true);

  // Expanded state map for notes with "Read more"
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});

  const toggleExpand = (noteId: string) => {
    setExpandedNotes((prev) => ({
      ...prev,
      [noteId]: !prev[noteId],
    }));
  };

  const openAddModal = () => {
    setNoteToEdit(null);
    setTitle('');
    setContent('');
    setSelectedCatIds([]);
    setColor(COLOR_OPTIONS[0].class);
    setPinned(true);
    setIsModalOpen(true);
  };

  const openEditModal = (note: FamilyNote) => {
    setNoteToEdit(note);
    setTitle(note.title);
    setContent(note.content);
    setSelectedCatIds(note.categoryIds || []);
    setColor(note.color || COLOR_OPTIONS[0].class);
    setPinned(Boolean(note.pinned));
    setIsModalOpen(true);
  };

  const toggleCategorySelection = (catId: string) => {
    setSelectedCatIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = stripEmojis(title).trim();
    const cleanContent = stripEmojis(content).trim();
    if (!cleanTitle || !cleanContent) return;

    const note: FamilyNote = {
      id: noteToEdit ? noteToEdit.id : `note_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: cleanTitle,
      content: cleanContent,
      categoryIds: selectedCatIds,
      pinned,
      color,
      familyId,
      createdAt: noteToEdit ? noteToEdit.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSaveNote(note);
    setIsModalOpen(false);
  };

  // Only display filter chips for categories that have at least one note
  const usedCategoryIds = React.useMemo(() => {
    const ids = new Set<string>();
    notes.forEach((n) => {
      n.categoryIds?.forEach((cId) => ids.add(cId));
    });
    return ids;
  }, [notes]);

  const usedCategories = React.useMemo(() => {
    return categories.filter((c) => usedCategoryIds.has(c.id));
  }, [categories, usedCategoryIds]);

  const filteredNotes = notes.filter((n) => {
    if (selectedCategory === 'all') return true;
    return n.categoryIds && n.categoryIds.includes(selectedCategory);
  });

  const getCategory = (catId: string) => categories.find((c) => c.id === catId);

  return (
    <div className="space-y-6">
      
      {/* Top Bar: Title on one line with button, and category filters below */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
            Family Notes
          </h2>

          <button
            onClick={openAddModal}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-md shadow-teal-500/20 transition-all whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Note
          </button>
        </div>

        {/* Category filter pills - only categories that are actually used in notes */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-1">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Notes ({notes.length})
          </button>
          {usedCategories.map((c) => {
            const count = notes.filter((n) => n.categoryIds?.includes(c.id)).length;
            return (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                  selectedCategory === c.id
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {c.icon && <span>{c.icon}</span>}
                <span>{c.name}</span>
                <span className="text-[10px] opacity-75 font-normal">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Notes Grid */}
      {filteredNotes.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-slate-200">
          <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
            <FileText className="w-6 h-6 text-slate-500" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            {notes.length === 0 ? 'No notes created yet' : 'No notes found for this category'}
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Create a note to keep track of important guidelines, emergency contacts, or home checklists.
          </p>
          <button
            onClick={openAddModal}
            className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
          >
            + Create First Note
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotes.map((note) => {
            const isExpanded = Boolean(expandedNotes[note.id]);
            // Check if note is long enough to show "Read more"
            const isLong = note.content.length > 140 || note.content.split('\n').length > 4;

            return (
              <div
                key={note.id}
                className={`rounded-3xl p-5 border shadow-xs transition-all relative flex flex-col justify-between ${
                  note.color || 'bg-amber-50 border-amber-200 text-amber-950'
                }`}
              >
                <div>
                  {/* Header: Title & Actions */}
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-1.5">
                      {note.pinned && (
                        <Pin className="w-3.5 h-3.5 text-amber-600 fill-amber-600 rotate-45 shrink-0" />
                      )}
                      <h4 className="font-extrabold text-sm sm:text-base leading-snug">
                        {note.title}
                      </h4>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {/* Edit Note Button (Requirement) */}
                      <button
                        onClick={() => openEditModal(note)}
                        className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-black/5 transition-opacity"
                        title="Edit note"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete Note Button */}
                      <button
                        onClick={() => onDeleteNote(note.id)}
                        className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-black/5 transition-opacity text-red-600"
                        title="Delete note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Content with 4-Line Clamping & Read More toggle (Requirement) */}
                  <div className="mt-1">
                    <p
                      className={`text-xs leading-relaxed whitespace-pre-wrap opacity-90 transition-all ${
                        isExpanded ? '' : 'line-clamp-4'
                      }`}
                    >
                      {note.content}
                    </p>

                    {isLong && (
                      <button
                        onClick={() => toggleExpand(note.id)}
                        className="mt-2 text-[11px] font-bold text-slate-900 underline hover:opacity-80 flex items-center gap-1 cursor-pointer"
                      >
                        {isExpanded ? (
                          <>
                            <span>Show less</span>
                            <ChevronUp className="w-3.5 h-3.5" />
                          </>
                        ) : (
                          <>
                            <span>Read more</span>
                            <ChevronDown className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Footer: Category Tags & Date */}
                <div className="mt-4 pt-3 border-t border-black/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold opacity-80">
                  <div className="flex flex-wrap gap-1">
                    {note.categoryIds && note.categoryIds.length > 0 ? (
                      note.categoryIds.map((cId) => {
                        const cat = getCategory(cId);
                        if (!cat) return null;
                        return (
                          <span
                            key={cat.id}
                            className="bg-black/5 px-2 py-0.5 rounded-md text-[10px] font-bold"
                          >
                            {cat.icon ? `${cat.icon} ` : ''}{cat.name}
                          </span>
                        );
                      })
                    ) : (
                      <span>General</span>
                    )}
                  </div>

                  <span>
                    {new Date(note.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Note Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
            
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <h3 className="font-extrabold text-base text-slate-800">
                {noteToEdit ? 'Edit Family Note' : 'Create New Family Note'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Note Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Dog Feeding Portions, Emma Allergy Guidelines..."
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-900 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Note Content *
                </label>
                <textarea
                  rows={6}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write clear instructions, dosage, or reminders..."
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-xs text-slate-900 bg-white resize-none"
                />
              </div>

              {/* Category tags */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Tagged Categories
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((c) => {
                    const isSelected = selectedCatIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleCategorySelection(c.id)}
                        className={`px-3 py-1 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {c.icon && <span>{c.icon}</span>}
                        <span>{c.name}</span>
                        {isSelected && <Check className="w-3 h-3 text-teal-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card Color */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Note Color Theme
                </label>
                <div className="flex items-center gap-2">
                  {COLOR_OPTIONS.map((opt, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setColor(opt.class)}
                      className={`w-7 h-7 rounded-full border-2 transition-transform ${
                        opt.class.split(' ')[0]
                      } ${color === opt.class ? 'scale-125 border-slate-900 ring-2 ring-teal-500/30' : 'border-slate-300'}`}
                      title={opt.label}
                    />
                  ))}
                </div>
              </div>

              {/* Pin toggle */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="pinNote"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="rounded-md border-slate-300 text-teal-600 focus:ring-teal-500 w-4 h-4"
                />
                <label htmlFor="pinNote" className="text-xs font-bold text-slate-700 cursor-pointer">
                  Pin to top of the board
                </label>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 shadow-md shadow-teal-500/20 transition-all"
                >
                  {noteToEdit ? 'Save Changes' : 'Publish Note'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
