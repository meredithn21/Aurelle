"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { briefings, chapterById, events, flagById, fmtDate, label, latestFlags, TODAY, type Evidence, type Mention } from "@/lib/data";
import { useStore } from "@/lib/store";
import { LogContactDialog, SourceViewer } from "@/components/dialogs";
import { Card, Empty, Field, PRIVACY_HELP, Tabs, Tag, btn, inputCls } from "@/components/ui";
import { ItemRow } from "@/components/ItemRow";

type Tab = "snapshot" | "leaders" | "events";
const TABS: { id: Tab; label: string }[] = [
  { id: "snapshot", label: "Snapshot" },
  { id: "leaders", label: "Leaders" },
  { id: "events", label: "Events" },
];
const OUTCOME_WORDS: Record<string, string> = {
  sent: "Check-in sent",
  contact_logged: "Logged by staff",
  dismissed: "Dismissed",
  snoozed: "Snoozed",
  open: "Still open",
};

export default function ChapterClient({ id }: { id: string }) {
  return (
    <Suspense>
      <ChapterPage id={id} />
    </Suspense>
  );
}

function ChapterPage({ id }: { id: string }) {
  const chapter = chapterById[id];
  const params = useSearchParams();
  const fromUrl = params.get("tab") as Tab | null;
  const [picked, setPicked] = useState<Tab | null>(null);
  const tab: Tab = picked ?? (fromUrl && TABS.some((x) => x.id === fromUrl) ? fromUrl : "snapshot");
  if (!chapter) return <Empty>We couldn&apos;t find that chapter.</Empty>;
  // Demo-only web address, shown as text (not a link).
  const website = `icaa.org/${chapter.name.replace(/\s+/g, "")}`;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/chapters" className="text-plum underline-offset-4 hover:underline">
          ← All chapters
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-5xl font-semibold">{chapter.name}</h1>
          <ContactCard website={website} email={chapter.email} social={SOCIAL[id] ?? []} />
        </div>
      </div>
      <Tabs tabs={TABS} active={tab} onChange={setPicked} label="Chapter sections" />
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "snapshot" && <Snapshot id={id} />}
        {tab === "leaders" && <Leaders id={id} />}
        {tab === "events" && <Events id={id} />}
      </div>
    </div>
  );
}

function Snapshot({ id }: { id: string }) {
  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <OpenItems id={id} />
          <SnoozedItems id={id} />
        </div>
        <Notes id={id} />
      </div>
      <History id={id} />
    </div>
  );
}

function OpenItems({ id }: { id: string }) {
  const { openItems } = useStore();
  const open = openItems.filter((f) => f.chapterId === id);
  return (
    <Card title="Open Items">
      {open.length === 0 ? (
        <Empty>No open items. All caught up here!</Empty>
      ) : (
        <ul className="divide-y divide-line">
          {open.map((f) => (
            <ItemRow key={f.id} f={f} showChapter={false} />
          ))}
        </ul>
      )}
    </Card>
  );
}

function SnoozedItems({ id }: { id: string }) {
  const { snoozedItems } = useStore();
  const snoozed = snoozedItems.filter((f) => f.chapterId === id);
  return (
    <Card title="Snoozed">
      {snoozed.length === 0 ? (
        <p className="text-muted">Nothing snoozed right now.</p>
      ) : (
        <ul className="divide-y divide-line">
          {snoozed.map((f) => (
            <ItemRow key={f.id} f={f} showChapter={false} />
          ))}
        </ul>
      )}
    </Card>
  );
}

function History({ id }: { id: string }) {
  const { contacts, item, reopen } = useStore();
  const [logOpen, setLogOpen] = useState(false);
  type Entry = { key: string; date: string; title: string; tag: string; tone: "teal" | "plain" | "orchid"; detail?: string; reopenId?: string };
  // A dismissed item can be reopened when the same issue is in this week's briefing and isn't already open.
  const current = new Map(latestFlags.filter((f) => f.chapterId === id).map((f) => [`${f.type}|${f.eventTitle ?? ""}`, f.id]));
  const reopenTarget = (itemId: string, type: string) => {
    const target = current.get(`${type}|${flagById[itemId]?.eventTitle ?? ""}`);
    return target && item(target).status !== "open" ? target : undefined;
  };
  const mine = contacts.filter((c) => c.chapterId === id);
  const byItem = new Map(mine.filter((c) => c.itemId).map((c) => [c.itemId!, c]));
  const entries: Entry[] = [];
  const contactDetail = (c?: (typeof mine)[number]) => (c ? `${c.channel} · ${c.staff}: ${c.note}` : undefined);

  for (const b of briefings) {
    for (const it of b.items) {
      if (it.chapterId !== id) continue;
      const c = byItem.get(it.id);
      if (b.live) {
        const s = item(it.id);
        const tag = s.status === "open" ? "Open in this week's briefing" : s.status === "sent" ? "Check-in sent" : s.status === "snoozed" ? `Snoozed until ${fmtDate(s.snoozeUntil)}` : "Dismissed";
        entries.push({
          key: it.id,
          date: s.date ?? b.date,
          title: label(it.type),
          tag,
          tone: s.status === "sent" ? "teal" : s.status === "open" ? "orchid" : "plain",
          detail: contactDetail(c),
          reopenId: s.status === "dismissed" ? it.id : undefined,
        });
      } else {
        const o = it.outcome ?? "open";
        entries.push({
          key: it.id,
          // A snooze is dated by the day it was set; its outcome date is when it came back.
          date: o === "snoozed" ? b.date : (it.outcomeDate ?? b.date),
          title: label(it.type),
          tag: o === "contact_logged" ? "Logged by staff" : o === "snoozed" && it.outcomeDate ? `Snoozed until ${fmtDate(it.outcomeDate)}` : OUTCOME_WORDS[o],
          tone: o === "sent" || o === "contact_logged" ? "teal" : "plain",
          detail: contactDetail(c),
          reopenId: o === "dismissed" ? reopenTarget(it.id, it.type) : undefined,
        });
      }
    }
  }
  // Contacts staff logged on their own, outside a briefing item.
  for (const c of mine.filter((c) => !c.itemId)) {
    entries.push({ key: c.id, date: c.date, title: "Contact Logged", tag: "Logged by staff", tone: "teal", detail: contactDetail(c) });
  }
  entries.sort((a, b) => b.date.localeCompare(a.date) || a.key.localeCompare(b.key));
  // Show Reopen once per issue, on its newest dismissed entry.
  const shown = new Set<string>();
  for (const e of entries) {
    if (!e.reopenId) continue;
    if (shown.has(e.reopenId)) e.reopenId = undefined;
    else shown.add(e.reopenId);
  }

  return (
    <Card
      title="History"
      action={
        <button type="button" className={btn.primary} onClick={() => setLogOpen(true)}>
          Log a contact
        </button>
      }
    >
      {entries.length === 0 ? (
        <Empty>Nothing here yet. A quick hello counts!</Empty>
      ) : (
        <ol className="max-h-[720px] space-y-4 overflow-y-auto pr-2">
          {entries.map((e) => (
            <li key={e.key} className="flex items-start gap-4 border-l-4 border-yellow pl-4">
              <div className="min-w-0 flex-1">
                <p className="text-muted">{fmtDate(e.date, { year: true })}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{e.title}</span>
                  <Tag tone={e.tone}>{e.tag}</Tag>
                </div>
                {e.detail && <p className="mt-1 text-ink">{e.detail}</p>}
              </div>
              {e.reopenId && (
                <button type="button" className={`${btn.secondary} self-center`} onClick={() => reopen(e.reopenId!)}>
                  Reopen
                </button>
              )}
            </li>
          ))}
        </ol>
      )}
      <LogContactDialog open={logOpen} onClose={() => setLogOpen(false)} chapterId={id} />
    </Card>
  );
}

function Leaders({ id }: { id: string }) {
  const leaders = chapterById[id].leaders;
  const words = (l: (typeof leaders)[number]) => {
    if (l.status === "vacant") return { text: "Open role", tone: "orchid" as const };
    if (l.status === "unlisted") return { text: l.name ? "Named elsewhere on the page, no term listed" : "Not listed on the page", tone: "plain" as const };
    if (l.status === "ended") return { text: `Term ended ${fmtDate(l.termEnd, { year: true })}`, tone: "coral" as const };
    return { text: "Current term", tone: "teal" as const };
  };
  return (
    <Card title="Leaders and Terms">
      <table className="w-full text-left">
        <thead className="border-b-2 border-line">
          <tr>
            <th className="px-4 py-3">Role</th>
            <th className="px-4 py-3">Name</th>
            <th className="px-4 py-3">Term</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {leaders.map((l, i) => {
            const w = words(l);
            return (
              <tr key={i}>
                <td className="px-4 py-3 font-semibold">{l.role}</td>
                <td className="px-4 py-3">{l.name ?? "Not listed"}</td>
                <td className="px-4 py-3">{l.termStart ? `${fmtDate(l.termStart, { year: true })} to ${fmtDate(l.termEnd, { year: true })}` : "Not listed"}</td>
                <td className="px-4 py-3">
                  <Tag tone={w.tone}>{w.text}</Tag>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-4 text-muted">From the public chapter page.</p>
    </Card>
  );
}

const SOURCE_TYPES = ["Chapter page", "Chapter message", "Newsletter", "Staff-submitted"];

function Events({ id }: { id: string }) {
  const { state, addMention } = useStore();
  const [source, setSource] = useState<Evidence | null>(null);
  const mine = events.filter((e) => e.chapterId === id);
  const upcoming = mine.filter((e) => !e.date || e.date >= TODAY).sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));
  const past = mine.filter((e) => e.date && e.date < TODAY).sort((a, b) => b.date!.localeCompare(a.date!));
  const flaggedLow = new Set(latestFlags.filter((f) => f.type === "EVENT_LOW_PROMOTION").map((f) => f.eventTitle));

  return (
    <div className="space-y-6">
      <Card title="Upcoming Events">
        {upcoming.length === 0 ? (
          <Empty>No upcoming events are listed right now. A good excuse to ask what&apos;s next!</Empty>
        ) : (
          <ul className="space-y-4">
            {upcoming.map((e) => {
              const mentions: Mention[] = [...(state.mentions[e.id] ?? []), ...e.mentions];
              return (
                <li key={e.id} className="rounded-xl border border-line">
                  <details>
                    <summary className="flex cursor-pointer flex-wrap items-center gap-3 p-4">
                      <span className="text-lg font-semibold">{e.title.split(": ")[1]}</span>
                      <span className="text-muted">{e.status === "postponed" ? "Postponed, new date to be announced" : fmtDate(e.date, { year: true, weekday: true })}</span>
                      {e.status === "cancelled" && <Tag tone="coral">Cancelled</Tag>}
                      {e.status === "postponed" && <Tag>Postponed</Tag>}
                      {(flaggedLow.has(e.title) || (e.lowPromotion && mentions.length === 0)) && e.status === "scheduled" && <Tag tone="orchid">Low promotion</Tag>}
                      <span className="ml-auto text-plum">
                        {mentions.length} mention{mentions.length === 1 ? "" : "s"}
                      </span>
                    </summary>
                    <div className="border-t border-line p-4">
                      <h3 className="mb-2 text-xl font-semibold">Event Mentions</h3>
                      {mentions.length === 0 ? (
                        <Empty>No recent mentions yet. A little promotion could help!</Empty>
                      ) : (
                        <ul className="space-y-2">
                          {mentions.map((m) => (
                            <li key={m.id} className="flex flex-wrap items-baseline justify-between gap-2">
                              <span>
                                <span className="font-semibold">{m.sourceType}</span> · {fmtDate(m.date, { year: true })}: “{m.quote}”
                              </span>
                              <button type="button" className="text-plum underline underline-offset-4" onClick={() => setSource({ sourceType: m.sourceType, quote: m.quote, date: m.date, url: m.url })}>
                                View source
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                      <AddEvidence onSave={(m) => addMention(e.id, m)} />
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <Card title="Past Events">
        {past.length === 0 ? (
          <Empty>No past events on record this year.</Empty>
        ) : (
          <ul className="max-h-[640px] divide-y divide-line overflow-y-auto pr-2">
            {past.map((e) => (
              <li key={e.id} className="flex justify-between gap-3 py-2">
                <span>{e.title.split(": ")[1]}</span>
                <span className="whitespace-nowrap text-muted">{fmtDate(e.date, { year: true })}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <SourceViewer evidence={source} onClose={() => setSource(null)} />
    </div>
  );
}

function AddEvidence({ onSave }: { onSave: (m: Omit<Mention, "id">) => void }) {
  const [sourceType, setSourceType] = useState("Staff-submitted");
  const [quote, setQuote] = useState("");
  const [date, setDate] = useState(TODAY);
  return (
    <form
      className="mt-4 space-y-3 rounded-xl bg-paper p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!quote.trim()) return;
        onSave({ sourceType, quote: quote.trim(), date, url: null });
        setQuote("");
      }}
    >
      <h4 className="font-semibold text-plum">Add Evidence</h4>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Source type">
          <select className={inputCls} value={sourceType} onChange={(e) => setSourceType(e.target.value)}>
            {SOURCE_TYPES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field label="Date">
          <input type="date" className={inputCls} value={date} max={TODAY} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
      <Field label="Short quote or summary" help={PRIVACY_HELP}>
        <input className={inputCls} value={quote} onChange={(e) => setQuote(e.target.value)} placeholder="Mentioned in the December newsletter" />
      </Field>
      <button type="submit" className={btn.secondary}>
        Save evidence
      </button>
    </form>
  );
}

function Notes({ id }: { id: string }) {
  const { notesFor, addNote, editNote } = useStore();
  const notes = notesFor(id);
  const [author, setAuthor] = useState("");
  const [text, setText] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  return (
    <div className="space-y-6">
      <FoldCard title="Add a Note">
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            addNote(id, author.trim() || "Demo staff", text.trim());
            setText("");
          }}
        >
          <Field label="Your first name or role">
            <input className={inputCls} value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Demo staff" />
          </Field>
          <Field label="Note" help={PRIVACY_HELP}>
            <textarea className={inputCls} rows={4} value={text} onChange={(e) => setText(e.target.value)} />
          </Field>
          <button type="submit" className={btn.primary}>
            Save note
          </button>
        </form>
      </FoldCard>
      <FoldCard title={`Staff Notes (${notes.length})`}>
        {notes.length === 0 ? (
          <Empty>No notes yet. Jot down anything future-you will thank you for.</Empty>
        ) : (
          <ul className="space-y-4">
            {notes.map((n) => (
              <li key={n.id} className="rounded-xl border border-line p-4">
                <p className="text-muted">
                  {fmtDate(n.date, { year: true })} · {n.author}
                  {n.edited ? " · edited" : ""}
                </p>
                {editing === n.id ? (
                  <form
                    className="mt-2 space-y-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (draft.trim()) editNote(n.id, draft.trim());
                      setEditing(null);
                    }}
                  >
                    <Field label="Edit note" help={PRIVACY_HELP}>
                      <textarea className={inputCls} rows={3} value={draft} onChange={(e) => setDraft(e.target.value)} />
                    </Field>
                    <div className="flex gap-2">
                      <button type="submit" className={btn.primary}>
                        Save
                      </button>
                      <button type="button" className={btn.secondary} onClick={() => setEditing(null)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <p className="mt-1">{n.text}</p>
                    <button
                      type="button"
                      className="mt-2 text-plum underline underline-offset-4"
                      onClick={() => {
                        setEditing(n.id);
                        setDraft(n.text);
                      }}
                    >
                      Edit
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </FoldCard>
    </div>
  );
}

/** A card that starts closed and opens when its title is selected. */
function FoldCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-2xl border border-line bg-white shadow-sm">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-6 [&::-webkit-details-marker]:hidden">
        <h2 className="text-2xl font-semibold">{title}</h2>
        <span aria-hidden className="text-2xl text-plum transition-transform group-open:rotate-180">
          ⌄
        </span>
      </summary>
      <div className="px-6 pb-6">{children}</div>
    </details>
  );
}

// Demo social accounts. Chapters whose page shows no working social link get none,
// and Virginia Commonwealth's LinkedIn link does not load, so it is left off.
type Social = "linkedin" | "instagram" | "facebook";
const SOCIAL: Record<string, Social[]> = {
  buffalo: ["linkedin", "instagram", "facebook"],
  wichita: ["linkedin", "instagram"],
  "greater-rochester": ["linkedin", "instagram"],
  duluth: ["linkedin"],
  "virginia-commonwealth": ["facebook"],
};
const SOCIAL_NAME: Record<Social, string> = { linkedin: "LinkedIn", instagram: "Instagram", facebook: "Facebook" };

function ContactCard({ website, email, social }: { website: string; email: string; social: Social[] }) {
  return (
    <div className="rounded-2xl border-2 border-[#BA4F6E] bg-white px-5 py-3 text-lg">
      <p className="flex items-center gap-2 text-muted">
        <GlobeIcon /> {website}
      </p>
      <p className="flex items-center gap-2 text-muted">
        <MailIcon /> {email}
      </p>
      {social.length > 0 && (
        <div className="mt-2 flex gap-3 text-[#BA4F6E]">
          {social.map((k) => (
            <SocialIcon key={k} kind={k} />
          ))}
        </div>
      )}
    </div>
  );
}

const iconProps = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

function GlobeIcon() {
  return (
    <svg {...iconProps} className="shrink-0 text-[#BA4F6E]" aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg {...iconProps} className="shrink-0 text-[#BA4F6E]" aria-hidden>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

function SocialIcon({ kind }: { kind: Social }) {
  const label = SOCIAL_NAME[kind];
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" role="img" aria-label={label}>
      <title>{label}</title>
      {kind === "linkedin" && (
        <>
          <rect x="2" y="2" width="20" height="20" rx="4" fill="currentColor" />
          <path d="M7 10v7M7 7v.01M11 17v-7m0 3a3 3 0 0 1 6 0v4" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" />
        </>
      )}
      {kind === "instagram" && (
        <>
          <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="17.3" cy="6.7" r="1.2" fill="currentColor" />
        </>
      )}
      {kind === "facebook" && (
        <>
          <rect x="2" y="2" width="20" height="20" rx="4" fill="currentColor" />
          <path d="M15.5 8H14a1.5 1.5 0 0 0-1.5 1.5V22M10 13h5" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" />
        </>
      )}
    </svg>
  );
}
