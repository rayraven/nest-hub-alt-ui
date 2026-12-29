import { useMemo, useState } from 'react';
import { Check, Pin, Plus, StickyNote, Trash2, X } from 'lucide-react';
import type { HouseholdNote, NoteColor } from '../../types/hub';
import { SimpleKeyboard } from '../SimpleKeyboard';
import { formatRelativePast } from '../../utils/format';

interface NotesPageProps {
  notes: HouseholdNote[];
  defaultAuthor: string;
  onAddNote: (payload: { text: string; authorName: string; color: NoteColor; pinned: boolean }) => void;
  onTogglePin: (id: string) => void;
  onToggleComplete: (id: string) => void;
  onDeleteNote: (id: string) => void;
}

const NOTE_PALETTES: Record<NoteColor, { card: string; swatch: string; label: string }> = {
  butter: {
    card: 'bg-[#f8e094] text-[#3d2e06] dark:bg-[#493b1a] dark:text-[#fbe8a6]',
    swatch: 'bg-[#f4d06b]',
    label: 'Butter',
  },
  sage: {
    card: 'bg-[#cde0d4] text-[#173628] dark:bg-[#23372c] dark:text-[#cbe8d6]',
    swatch: 'bg-[#a8cab5]',
    label: 'Sage',
  },
  lavender: {
    card: 'bg-[#d6cdf0] text-[#2c214d] dark:bg-[#32294a] dark:text-[#e1d8fa]',
    swatch: 'bg-[#b9abe2]',
    label: 'Lavender',
  },
  peach: {
    card: 'bg-[#f8d0ba] text-[#4c2210] dark:bg-[#492c1f] dark:text-[#fcd8c4]',
    swatch: 'bg-[#efb090]',
    label: 'Peach',
  },
};

export function NotesPage({
  notes,
  defaultAuthor,
  onAddNote,
  onTogglePin,
  onToggleComplete,
  onDeleteNote,
}: NotesPageProps) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [text, setText] = useState('');
  const [authorName, setAuthorName] = useState(defaultAuthor);
  const [color, setColor] = useState<NoteColor>('butter');
  const [pinned, setPinned] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<HouseholdNote | null>(null);
  const [activeField, setActiveField] = useState<'text' | 'author' | null>(null);

  const sortedNotes = useMemo(() => {
    return [...notes].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      return b.createdAt - a.createdAt;
    });
  }, [notes]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned) return;
    onAddNote({
      text: cleaned.slice(0, 400),
      authorName: authorName.trim().slice(0, 40) || defaultAuthor || 'Home',
      color,
      pinned,
    });
    setText('');
    setPinned(false);
    setComposerOpen(false);
  };

  return (
    <div className="flex h-full w-full flex-col gap-4 overflow-hidden p-4 sm:p-6">
      {/* Header */}
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--ink)]">
            Household Notes
          </h1>
          <span className="text-sm text-[var(--ink-muted)]">Saved in this browser</span>
        </div>

        <button
          type="button"
          onClick={() => {
            setAuthorName(defaultAuthor);
            setComposerOpen(true);
          }}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--accent)] px-5 font-display text-sm font-semibold text-[var(--on-accent)] transition-transform active:scale-95"
        >
          <Plus className="h-4 w-4" />
          New Note
        </button>
      </div>

      {/* Notes Grid */}
      <div className="mx-auto min-h-0 w-full max-w-6xl flex-1 overflow-y-auto pr-1">
        {sortedNotes.length === 0 ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-[32px] bg-[var(--surface-1)] p-8 text-center">
            <StickyNote className="mb-3 h-10 w-10 text-[var(--ink-muted)] opacity-60" />
            <p className="font-display text-2xl font-semibold text-[var(--ink)]">
              Leave a note for the house
            </p>
            <p className="mt-1.5 max-w-md text-sm text-[var(--ink-muted)]">
              Post grocery reminders, delivery windows, or quick messages everyone sees on the
              counter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {sortedNotes.map((note) => {
              const palette = NOTE_PALETTES[note.color] || NOTE_PALETTES.butter;
              return (
                <article
                  key={note.id}
                  className={`flex min-h-[168px] flex-col justify-between rounded-[30px] p-5 transition-opacity ${palette.card} ${
                    note.completed ? 'opacity-60' : ''
                  }`}
                >
                  <div className="space-y-2">
                    {note.pinned && (
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold opacity-80">
                        <Pin className="h-3.5 w-3.5" />
                        <span>Pinned</span>
                      </div>
                    )}
                    <p
                      className={`font-display text-2xl font-medium leading-snug break-words ${
                        note.completed ? 'line-through' : ''
                      }`}
                    >
                      {note.text}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <span className="text-sm opacity-75">
                      {note.authorName} · {formatRelativePast(note.createdAt)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onTogglePin(note.id)}
                        aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                        className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-black/10 transition-colors hover:bg-black/20 dark:bg-white/10"
                      >
                        <Pin className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleComplete(note.id)}
                        aria-label={note.completed ? 'Mark note active' : 'Mark note done'}
                        className={`inline-flex h-[42px] w-[42px] items-center justify-center rounded-full transition-colors ${
                          note.completed
                            ? 'bg-black/25 dark:bg-white/25'
                            : 'bg-black/10 hover:bg-black/20 dark:bg-white/10'
                        }`}
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(note)}
                        aria-label="Delete note"
                        className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full bg-black/10 transition-colors hover:bg-black/20 dark:bg-white/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Note Composer */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          onClick={() => setComposerOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md space-y-4 rounded-[32px] bg-[var(--surface-1)] p-6 text-[var(--ink)] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold">New Household Note</h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                aria-label="Close note composer"
                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full bg-[var(--surface-2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <textarea
              value={text}
              readOnly
              onClick={() => setActiveField('text')}
              onFocus={() => setActiveField('text')}
              maxLength={400}
              rows={3}
              placeholder="Tap to type a note for the house…"
              className="w-full cursor-pointer resize-none rounded-2xl bg-[var(--surface-2)] p-4 text-base text-[var(--ink)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                readOnly
                value={authorName}
                onClick={() => setActiveField('author')}
                onFocus={() => setActiveField('author')}
                maxLength={40}
                placeholder="From (name)"
                className="h-[44px] cursor-pointer rounded-2xl bg-[var(--surface-2)] px-4 text-sm text-[var(--ink)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
              <button
                type="button"
                onClick={() => setPinned((p) => !p)}
                className={`inline-flex h-[44px] items-center justify-center gap-2 rounded-2xl text-sm font-semibold transition-colors ${
                  pinned
                    ? 'bg-[var(--accent-container)] text-[var(--on-accent-container)]'
                    : 'bg-[var(--surface-2)] text-[var(--ink-muted)]'
                }`}
              >
                <Pin className="h-4 w-4" />
                {pinned ? 'Pinned' : 'Pin note'}
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              {(Object.keys(NOTE_PALETTES) as NoteColor[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setColor(key)}
                  aria-label={`${NOTE_PALETTES[key].label} card color`}
                  className={`h-10 w-10 rounded-full ${NOTE_PALETTES[key].swatch} transition-transform ${
                    color === key ? 'scale-110 ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--surface-1)]' : ''
                  }`}
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={!text.trim()}
              className="h-[50px] w-full rounded-full bg-[var(--accent)] font-display text-base font-semibold text-[var(--on-accent)] disabled:opacity-45"
            >
              Post Note
            </button>
          </form>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          onClick={() => setPendingDelete(null)}
        >
          <div
            className="w-full max-w-sm space-y-4 rounded-[28px] bg-[var(--surface-1)] p-6 text-[var(--ink)] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-xl font-semibold">Delete this note?</h2>
            <p className="line-clamp-3 text-sm text-[var(--ink-muted)]">
              &ldquo;{pendingDelete.text}&rdquo; will be removed from your household board.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="min-h-[44px] rounded-full bg-[var(--surface-2)] px-5 text-sm font-medium text-[var(--ink)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteNote(pendingDelete.id);
                  setPendingDelete(null);
                }}
                className="min-h-[44px] rounded-full bg-[#b43b30] px-5 text-sm font-semibold text-white"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <SimpleKeyboard
        isOpen={activeField !== null}
        label={activeField === 'author' ? 'From' : 'Note'}
        value={activeField === 'author' ? authorName : text}
        placeholder={activeField === 'author' ? 'Your name' : 'Pick up oat milk and bread'}
        maxLength={activeField === 'author' ? 30 : 200}
        onChange={(nextVal) => {
          if (activeField === 'author') setAuthorName(nextVal);
          else setText(nextVal);
        }}
        onDone={() => setActiveField(null)}
      />
    </div>
  );
}
