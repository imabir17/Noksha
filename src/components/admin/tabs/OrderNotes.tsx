"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pencil, Pin, PinOff, Send, StickyNote, Trash2 } from "lucide-react";
import {
  formatRelativeTime,
  NOTE_TAGS,
  NoteTag,
  OrderNote,
  parseOrderNotes,
  serializeOrderNotes,
} from "../adminTypes";
import { useAdmin } from "../hooks/useAdminData";
import { Badge, Button, IconButton, Textarea, Tone, Tooltip } from "../ui";

const TAG_TONE: Record<NoteTag, Tone> = {
  general: "neutral",
  packaging: "accent",
  payment: "warning",
  delivery: "info",
  customer: "success",
};

function newNoteId() {
  return `n_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * CRM-style internal notes for an order: timestamped, attributed, tagged,
 * pinnable, editable, with undoable delete. Stored as JSON in the existing
 * `internal_notes` column (legacy plain-text notes are migrated on read).
 */
export default function OrderNotes({
  raw,
  onSave,
}: {
  raw: string;
  onSave: (serialized: string) => Promise<boolean>;
}) {
  const { data, notify } = useAdmin();
  const authorName = data.user.name;

  const [notes, setNotes] = useState<OrderNote[]>(() => parseOrderNotes(raw));
  const [text, setText] = useState("");
  const [tag, setTag] = useState<NoteTag>("general");
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [filter, setFilter] = useState<NoteTag | "all">("all");
  const savingRef = useRef(false);

  // Re-sync when the server value changes (e.g. another staff member added a note)
  useEffect(() => {
    if (!savingRef.current) setNotes(parseOrderNotes(raw));
  }, [raw]);

  const persist = async (next: OrderNote[]): Promise<boolean> => {
    const prev = notes;
    setNotes(next);
    savingRef.current = true;
    setBusy(true);
    const ok = await onSave(serializeOrderNotes(next));
    savingRef.current = false;
    setBusy(false);
    if (!ok) {
      setNotes(prev);
      notify("Couldn't save note — please try again", { variant: "error" });
    }
    return ok;
  };

  const addNote = async () => {
    const clean = text.trim();
    if (!clean || busy) return;
    const note: OrderNote = {
      id: newNoteId(),
      text: clean,
      by: authorName,
      at: new Date().toISOString(),
      tag,
      pinned: false,
    };
    const ok = await persist([note, ...notes]);
    if (ok) setText("");
  };

  const togglePin = (id: string) =>
    persist(notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));

  const saveEdit = async (id: string) => {
    const clean = editText.trim();
    if (!clean) return;
    const ok = await persist(
      notes.map((n) =>
        n.id === id ? { ...n, text: clean, editedAt: new Date().toISOString() } : n
      )
    );
    if (ok) setEditingId(null);
  };

  const removeNote = async (id: string) => {
    const before = notes;
    const ok = await persist(notes.filter((n) => n.id !== id));
    if (ok) {
      notify("Note deleted", {
        variant: "info",
        action: { label: "Undo", onClick: () => void persist(before) },
      });
    }
  };

  const visible = useMemo(() => {
    const list = filter === "all" ? notes : notes.filter((n) => n.tag === filter);
    return [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return new Date(b.at || 0).getTime() - new Date(a.at || 0).getTime();
    });
  }, [notes, filter]);

  const tagCounts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const n of notes) c[n.tag] = (c[n.tag] || 0) + 1;
    return c;
  }, [notes]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[13px] font-semibold text-a-text-1">
          <StickyNote className="w-4 h-4 text-a-text-3" />
          <span>
            Internal notes <span className="font-num text-a-text-3 font-normal">({notes.length})</span>
          </span>
        </div>
        {busy && <span className="text-[12px] text-a-text-3">Saving…</span>}
      </div>

      {/* Composer */}
      <div className="rounded-[10px] border border-a-border bg-a-subtle p-2.5 space-y-2.5 focus-within:border-a-accent focus-within:shadow-[var(--a-ring)] transition-[border-color,box-shadow] duration-150">
        <Textarea
          rows={2}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
              e.preventDefault();
              void addNote();
            }
          }}
          placeholder="Add a private note — packaging details, payment follow-up, delivery instructions…"
          className="!bg-transparent !border-transparent !shadow-none !p-1 resize-none"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {NOTE_TAGS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTag(t.id)}
                aria-pressed={tag === t.id}
                className={`admin-press px-2.5 min-h-[28px] rounded-full text-[12px] font-medium cursor-pointer border ${
                  tag === t.id
                    ? "bg-a-ink-btn text-a-on-ink border-transparent"
                    : "bg-a-surface text-a-text-2 border-a-border hover:text-a-text-1"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <Button
            variant="primary"
            size="sm"
            kbd="⌘↵"
            leftIcon={<Send className="w-3.5 h-3.5" />}
            disabled={!text.trim()}
            loading={busy && Boolean(text.trim())}
            onClick={addNote}
          >
            Add note
          </Button>
        </div>
      </div>

      {/* Filter chips */}
      {notes.length > 1 && (
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`px-2.5 min-h-[26px] rounded-full text-[12px] cursor-pointer ${
              filter === "all" ? "bg-a-subtle text-a-text-1 font-medium" : "text-a-text-3 hover:text-a-text-1"
            }`}
          >
            All
          </button>
          {NOTE_TAGS.filter((t) => tagCounts[t.id]).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`px-2.5 min-h-[26px] rounded-full text-[12px] cursor-pointer ${
                filter === t.id ? "bg-a-subtle text-a-text-1 font-medium" : "text-a-text-3 hover:text-a-text-1"
              }`}
            >
              {t.label} <span className="font-num">{tagCounts[t.id]}</span>
            </button>
          ))}
        </div>
      )}

      {/* Notes timeline */}
      {visible.length === 0 ? (
        <p className="text-[13px] text-a-text-3 py-2">
          {notes.length === 0
            ? "No notes yet. Notes are private to your studio team and never shown to the customer."
            : "No notes with this tag."}
        </p>
      ) : (
        <ul className="space-y-2">
          {visible.map((n) => {
            const isEditing = editingId === n.id;
            return (
              <li
                key={n.id}
                className={`group rounded-[10px] border p-3 ${
                  n.pinned ? "bg-a-accent-soft border-a-accent/40" : "bg-a-surface border-a-border"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-wrap">
                    <span className="w-6 h-6 rounded-full bg-a-subtle border border-a-border text-[12px] font-medium text-a-text-1 flex items-center justify-center shrink-0">
                      {(n.by || "S").slice(0, 1).toUpperCase()}
                    </span>
                    <span className="text-[13px] font-medium text-a-text-1 truncate">{n.by}</span>
                    <Badge tone={TAG_TONE[n.tag]}>{NOTE_TAGS.find((t) => t.id === n.tag)?.label}</Badge>
                    {n.pinned && (
                      <span className="inline-flex items-center gap-1 text-[12px] text-a-accent-text font-medium">
                        <Pin className="w-3 h-3" /> Pinned
                      </span>
                    )}
                  </div>
                  {n.at ? (
                    <Tooltip content={new Date(n.at).toLocaleString("en-GB")} side="bottom">
                      <span className="font-num text-[12px] text-a-text-3 shrink-0 cursor-default">
                        {formatRelativeTime(n.at)}
                        {n.editedAt ? " · edited" : ""}
                      </span>
                    </Tooltip>
                  ) : (
                    <span className="text-[12px] text-a-text-3 shrink-0">Earlier note</span>
                  )}
                </div>

                {isEditing ? (
                  <div className="mt-2 space-y-2">
                    <Textarea
                      rows={3}
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                          e.preventDefault();
                          void saveEdit(n.id);
                        }
                        if (e.key === "Escape") {
                          e.stopPropagation();
                          setEditingId(null);
                        }
                      }}
                      autoFocus
                    />
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="secondary" size="sm" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={!editText.trim()}
                        onClick={() => saveEdit(n.id)}
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="mt-2 text-[13px] leading-5 text-a-text-1 whitespace-pre-wrap break-words">
                      {n.text}
                    </p>
                    <div className="mt-2 flex items-center justify-end gap-0.5 -mb-1 -mr-1">
                      <IconButton
                        aria-label={n.pinned ? "Unpin note" : "Pin note"}
                        tooltip={n.pinned ? "Unpin" : "Pin to top"}
                        onClick={() => togglePin(n.id)}
                      >
                        {n.pinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                      </IconButton>
                      <IconButton
                        aria-label="Edit note"
                        tooltip="Edit"
                        onClick={() => {
                          setEditingId(n.id);
                          setEditText(n.text);
                        }}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </IconButton>
                      <IconButton
                        aria-label="Delete note"
                        tooltip="Delete"
                        onClick={() => removeNote(n.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </IconButton>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
