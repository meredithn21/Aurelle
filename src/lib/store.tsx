"use client";

// Demo state. Everything lives in React state and localStorage. Nothing here makes a network request.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { addDays, baseContacts, briefings, chapterById, latestFlags, label, TODAY, type Contact, type Mention, type Note } from "./data";

export type ItemStatus = "open" | "sent" | "dismissed" | "snoozed";
export type ItemState = {
  status: ItemStatus;
  snoozeUntil?: string;
  inaccurate?: boolean;
  inaccurateNote?: string;
  to?: string;
  subject?: string;
  body?: string;
  date?: string;
};
export type ActionKind = "Sent" | "Dismissed" | "Snoozed" | "Reopened" | "Contact logged" | "Flagged inaccurate";
export type Action = { id: string; date: string; kind: ActionKind; chapterId: string; text: string; itemId?: string };

type State = {
  v: 10;
  signedIn: boolean;
  items: Record<string, ItemState>;
  contacts: Contact[];
  addedNotes: (Note & { chapterId: string })[];
  noteEdits: Record<string, string>;
  mentions: Record<string, Mention[]>;
  actions: Action[];
};

const KEY = "aurelle-demo-state";

const liveBriefing = briefings.find((b) => b.live);

// This week's carried-over items arrive already handled (set in scripts/generate-data.mjs).
function seedItems(): Record<string, ItemState> {
  const out: Record<string, ItemState> = {};
  for (const i of liveBriefing?.items ?? []) if (i.initial) out[i.id] = { ...i.initial };
  return out;
}

// The last things staff did: this week's handled items, then the Nov 30 briefing.
function seedActions(): Action[] {
  const kindFor: Record<string, ActionKind> = { sent: "Sent", dismissed: "Dismissed", snoozed: "Snoozed", contact_logged: "Contact logged" };
  const thisWeek = (liveBriefing?.items ?? [])
    .filter((i) => i.initial)
    .map((i) => ({ date: i.initial!.date, kind: kindFor[i.initial!.status], chapterId: i.chapterId, text: label(i.type), itemId: i.id }));
  const nov30 = (briefings.find((b) => b.date === "2026-11-30")?.items ?? [])
    .filter((i) => i.outcome && kindFor[i.outcome])
    // A snoozed item's outcome date is when it comes back, so the snooze itself is dated early in that week (Mon to Wed).
    .map((i, n) => ({
      date: i.outcome === "snoozed" ? addDays("2026-11-30", n % 3) : (i.outcomeDate ?? "2026-11-30"),
      kind: kindFor[i.outcome!],
      chapterId: i.chapterId,
      text: label(i.type),
      itemId: i.id,
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
  // Newest first; on the same day, mix chapters rather than grouping them.
  const all = [...thisWeek, ...nov30].sort((a, b) => b.date.localeCompare(a.date) || (a.itemId.split("-").at(-1) ?? "").localeCompare(b.itemId.split("-").at(-1) ?? "") || a.chapterId.localeCompare(b.chapterId));
  return all.slice(0, 50).map((a, n) => ({ ...a, id: `seed-${n}` }));
}

function initialState(): State {
  return { v: 10, signedIn: false, items: seedItems(), contacts: [], addedNotes: [], noteEdits: {}, mentions: {}, actions: seedActions() };
}

type Toast = { id: number; text: string };

type Ctx = {
  ready: boolean;
  state: State;
  item: (id: string) => ItemState;
  openItems: typeof latestFlags;
  snoozedItems: typeof latestFlags;
  contacts: Contact[];
  lastContacted: (chapterId: string) => string | null;
  notesFor: (chapterId: string) => (Note & { edited?: boolean })[];
  accuracy: { total: number; inaccurate: number; pct: number };
  signIn: () => void;
  signOut: () => void;
  saveDraft: (id: string, f: { to: string; subject: string; body: string }) => void;
  send: (id: string, f: { to: string; subject: string; body: string }) => void;
  dismiss: (id: string) => void;
  reopen: (id: string) => void;
  snooze: (id: string, until: string) => void;
  flagInaccurate: (id: string, note: string) => void;
  logContact: (c: Omit<Contact, "id">) => void;
  addNote: (chapterId: string, author: string, text: string) => void;
  editNote: (noteId: string, text: string) => void;
  addMention: (eventId: string, m: Omit<Mention, "id">) => void;
  reset: () => void;
  toasts: Toast[];
  toast: (text: string) => void;
};

const StoreCtx = createContext<Ctx | null>(null);
let counter = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(initialState);
  const [ready, setReady] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Loading saved demo state once on mount; it can't be read during the server render.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (parsed && parsed.v === 10) setState(parsed);
      }
    } catch {
      // Storage unavailable or corrupt: start fresh.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors; the demo still works for this visit.
    }
  }, [state, ready]);

  const toast = useCallback((text: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  const item = useCallback((id: string): ItemState => state.items[id] ?? { status: "open" }, [state.items]);

  const isOpen = useCallback(
    (id: string) => {
      const s = state.items[id];
      if (!s) return true;
      if (s.status === "snoozed") return !!s.snoozeUntil && s.snoozeUntil <= TODAY;
      return s.status === "open";
    },
    [state.items]
  );

  const openItems = useMemo(() => latestFlags.filter((f) => isOpen(f.id)).sort((a, b) => a.firstFlagged.localeCompare(b.firstFlagged) || a.id.localeCompare(b.id)), [isOpen]);
  const snoozedItems = useMemo(() => latestFlags.filter((f) => state.items[f.id]?.status === "snoozed" && !isOpen(f.id)), [state.items, isOpen]);

  const contacts = useMemo(() => [...state.contacts, ...baseContacts].sort((a, b) => b.date.localeCompare(a.date)), [state.contacts]);
  const lastContacted = useCallback((cid: string) => contacts.find((c) => c.chapterId === cid)?.date ?? null, [contacts]);

  const notesFor = useCallback(
    (cid: string) => {
      const base = chapterById[cid]?.notes ?? [];
      const added = state.addedNotes.filter((n) => n.chapterId === cid);
      return [...added, ...base]
        .map((n) => (state.noteEdits[n.id] !== undefined ? { ...n, text: state.noteEdits[n.id], edited: true } : n))
        .sort((a, b) => b.date.localeCompare(a.date));
    },
    [state.addedNotes, state.noteEdits]
  );

  const accuracy = useMemo(() => {
    let total = 0;
    let inaccurate = 0;
    for (const b of briefings) {
      for (const i of b.items) {
        total++;
        if (b.live ? state.items[i.id]?.inaccurate : i.inaccurate) inaccurate++;
      }
    }
    return { total, inaccurate, pct: total ? (100 * (total - inaccurate)) / total : 100 };
  }, [state.items]);

  const addAction = (s: State, a: Omit<Action, "id" | "date">): Action[] => [{ ...a, id: uid("a"), date: TODAY }, ...s.actions].slice(0, 50);
  const chName = (id: string) => latestFlags.find((f) => f.id === id);

  const api: Ctx = {
    ready,
    state,
    item,
    openItems,
    snoozedItems,
    contacts,
    lastContacted,
    notesFor,
    accuracy,
    toasts,
    toast,
    signIn: () => setState((s) => ({ ...s, signedIn: true })),
    signOut: () => setState((s) => ({ ...s, signedIn: false })),
    saveDraft: (id, f) => setState((s) => ({ ...s, items: { ...s.items, [id]: { ...(s.items[id] ?? { status: "open" }), ...f } } })),
    send: (id, f) => {
      const flag = chName(id);
      if (!flag) return;
      setState((s) => ({
        ...s,
        items: { ...s.items, [id]: { ...(s.items[id] ?? {}), ...f, status: "sent", date: TODAY } },
        contacts: [{ id: uid("k"), date: TODAY, chapterId: flag.chapterId, channel: "Aurelle email", staff: "Demo staff", note: `Sent: ${f.subject}`, itemId: id }, ...s.contacts],
        actions: addAction(s, { kind: "Sent", chapterId: flag.chapterId, text: flag.label, itemId: id }),
      }));
      toast("Nice work! Marked as sent.");
    },
    dismiss: (id) => {
      const flag = chName(id);
      if (!flag) return;
      setState((s) => ({
        ...s,
        items: { ...s.items, [id]: { ...(s.items[id] ?? {}), status: "dismissed", date: TODAY } },
        actions: addAction(s, { kind: "Dismissed", chapterId: flag.chapterId, text: flag.label, itemId: id }),
      }));
      toast("Dismissed. One less thing on your plate.");
    },
    reopen: (id) => {
      const flag = chName(id);
      if (!flag) return;
      setState((s) => ({
        ...s,
        items: { ...s.items, [id]: { ...(s.items[id] ?? {}), status: "open", snoozeUntil: undefined, date: TODAY } },
        actions: addAction(s, { kind: "Reopened", chapterId: flag.chapterId, text: flag.label, itemId: id }),
      }));
      toast("Reopened. It's back on your list.");
    },
    snooze: (id, until) => {
      const flag = chName(id);
      if (!flag) return;
      setState((s) => ({
        ...s,
        items: { ...s.items, [id]: { ...(s.items[id] ?? {}), status: "snoozed", snoozeUntil: until, date: TODAY } },
        actions: addAction(s, { kind: "Snoozed", chapterId: flag.chapterId, text: flag.label, itemId: id }),
      }));
      toast("Snoozed. We'll bring it back when it's time.");
    },
    flagInaccurate: (id, note) => {
      const flag = chName(id);
      if (!flag) return;
      setState((s) => ({
        ...s,
        items: { ...s.items, [id]: { ...(s.items[id] ?? { status: "open" }), inaccurate: true, inaccurateNote: note } },
        actions: addAction(s, { kind: "Flagged inaccurate", chapterId: flag.chapterId, text: flag.label, itemId: id }),
      }));
    },
    logContact: (c) => {
      setState((s) => ({
        ...s,
        contacts: [{ ...c, id: uid("k") }, ...s.contacts],
        actions: [{ id: uid("a"), date: c.date, kind: "Contact logged" as ActionKind, chapterId: c.chapterId, text: c.channel }, ...s.actions].slice(0, 50),
      }));
      toast("Contact logged. Thanks for keeping the record current!");
    },
    addNote: (chapterId, author, text) => {
      setState((s) => ({ ...s, addedNotes: [{ id: uid("n"), chapterId, date: TODAY, author, text }, ...s.addedNotes] }));
      toast("Note saved.");
    },
    editNote: (noteId, text) => {
      setState((s) => ({ ...s, noteEdits: { ...s.noteEdits, [noteId]: text } }));
      toast("Note updated.");
    },
    addMention: (eventId, m) => {
      setState((s) => ({ ...s, mentions: { ...s.mentions, [eventId]: [{ ...m, id: uid("m") }, ...(s.mentions[eventId] ?? [])] } }));
      toast("Evidence added. Thank you!");
    },
    reset: () => {
      setState({ ...initialState(), signedIn: true });
      toast("Demo reset. Fresh start!");
    },
  };

  return <StoreCtx.Provider value={api}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
