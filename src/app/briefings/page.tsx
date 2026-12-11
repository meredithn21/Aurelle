"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { addDays, briefings, chapterById, chapters, events, exceptions, fmtDate, label, type Briefing, type Outcome } from "@/lib/data";
import { useStore, type ItemState } from "@/lib/store";
import { LogContactDialog } from "@/components/dialogs";
import { Card, Empty, Logo, Modal, Tabs, Tag, btn, inputCls } from "@/components/ui";

type Tab = "briefings" | "log";
type Row = {
  b: Briefing;
  items: { id: string; chapterId: string; type: string; summary: string; outcome: Outcome; inaccurate: boolean }[];
  made: number;
  actions: number;
  dismissed: number;
  snoozed: number;
  open: number;
  inaccurate: number;
  accuracy: number;
};

function liveOutcome(s: ItemState | undefined): Outcome {
  if (!s) return "open";
  if (s.status === "sent") return "sent";
  if (s.status === "dismissed") return "dismissed";
  if (s.status === "snoozed") return "snoozed";
  return "open";
}

export default function BriefingsPage() {
  return (
    <Suspense>
      <BriefingsPageInner />
    </Suspense>
  );
}

function BriefingsPageInner() {
  // The tab comes from the address (?tab=log opens the Contact Log) until staff pick one.
  const params = useSearchParams();
  const [picked, setPicked] = useState<Tab | null>(null);
  const tab: Tab = picked ?? (params.get("tab") === "log" ? "log" : "briefings");
  const setTab = setPicked;
  return (
    <div className="space-y-6">
      <h1 className="text-5xl font-semibold">Past Briefings</h1>
      <Tabs
        tabs={[
          { id: "briefings", label: "Briefings" },
          { id: "log", label: "Contact Log" },
        ]}
        active={tab}
        onChange={setTab}
        label="Past Briefings sections"
      />
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "briefings" ? <BriefingsTab /> : <ContactLog />}
      </div>
    </div>
  );
}

function BriefingsTab() {
  const { state } = useStore();
  const [openDate, setOpenDate] = useState<string | null>(null);
  const [range, setRange] = useState<"5" | "13" | "all">("5");

  const rows: Row[] = useMemo(
    () =>
      [...briefings].reverse().map((b) => {
        const items = b.items.map((i) => ({
          id: i.id,
          chapterId: i.chapterId,
          type: i.type,
          summary: i.summary,
          outcome: b.live ? liveOutcome(state.items[i.id]) : (i.outcome ?? "open"),
          inaccurate: b.live ? !!state.items[i.id]?.inaccurate : !!i.inaccurate,
        }));
        const count = (o: Outcome) => items.filter((i) => i.outcome === o).length;
        const inaccurate = items.filter((i) => i.inaccurate).length;
        return {
          b,
          items,
          made: items.length,
          actions: count("sent") + count("contact_logged"),
          dismissed: count("dismissed"),
          snoozed: count("snoozed"),
          open: count("open"),
          inaccurate,
          accuracy: items.length ? (100 * (items.length - inaccurate)) / items.length : 100,
        };
      }),
    [state.items]
  );

  const selected = rows.find((r) => r.b.date === openDate) ?? null;
  const inRange = range === "all" ? rows : rows.slice(0, Number(range));
  const byType = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of inRange) for (const i of r.items) m.set(i.type, (m.get(i.type) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [inRange]);
  const maxType = Math.max(1, ...byType.map((x) => x[1]));

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Accuracy Over Time">
          <p className="-mt-2 mb-3 text-muted">Share of suggestions not flagged as inaccurate. If a week drops under 90%, we pause and check the rules.</p>
          <Sparkline values={[...rows].reverse().map((r) => r.accuracy)} dates={[...rows].reverse().map((r) => r.b.date)} />
        </Card>
        <Card
          title="Flags by Type"
          action={
            <label className="flex items-center gap-2">
              <span className="text-muted">Range</span>
              <select className={`${inputCls} w-auto`} value={range} onChange={(e) => setRange(e.target.value as typeof range)}>
                <option value="5">Last 5 Mondays</option>
                <option value="13">Last 13 Mondays</option>
                <option value="all">Year to date</option>
              </select>
            </label>
          }
        >
          <ul className="space-y-2">
            {byType.map(([t, n]) => (
              <li key={t} className="grid grid-cols-[14rem_1fr_3rem] items-center gap-3">
                <span>{label(t)}</span>
                <span className="h-4 rounded-full bg-paper" aria-hidden>
                  <span className="block h-4 rounded-full bg-orchid" style={{ width: `${(100 * n) / maxType}%` }} />
                </span>
                <span className="text-right font-semibold">{n}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Every Monday Briefing">
        <p className="-mt-2 mb-4 text-muted">Suggestions made = actions taken + dismissed + snoozed + still open. Select a Monday to open its email.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b-2 border-line">
              <tr>
                <th className="px-3 py-2">Monday</th>
                <th className="px-3 py-2">Suggestions Made</th>
                <th className="px-3 py-2">Actions Taken</th>
                <th className="px-3 py-2">Dismissed</th>
                <th className="px-3 py-2">Snoozed</th>
                <th className="px-3 py-2">Still Open</th>
                <th className="px-3 py-2">Flagged Inaccurate</th>
                <th className="px-3 py-2">Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.b.date} className="hover:bg-paper">
                  <td className="px-3 py-2">
                    <button type="button" className="font-semibold text-plum underline underline-offset-4" onClick={() => setOpenDate(r.b.date)}>
                      {fmtDate(r.b.date, { year: true })}
                    </button>
                    {r.b.live && <span className="ml-2"><Tag tone="yellow">This week</Tag></span>}
                  </td>
                  <td className="px-3 py-2">{r.made}</td>
                  <td className="px-3 py-2">{r.actions}</td>
                  <td className="px-3 py-2">{r.dismissed}</td>
                  <td className="px-3 py-2">{r.snoozed}</td>
                  <td className="px-3 py-2">{r.open}</td>
                  <td className="px-3 py-2">{r.inaccurate}</td>
                  <td className="px-3 py-2">
                    <span className={r.accuracy < 90 ? "font-semibold text-coral-dark" : ""}>{Math.round(r.accuracy)}%</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={!!selected} onClose={() => setOpenDate(null)} title={selected ? `Monday briefing, ${fmtDate(selected.b.date, { year: true })}` : "Briefing"} side wide>
        {selected && <BriefingEmail row={selected} />}
      </Modal>
    </div>
  );
}

function Sparkline({ values, dates }: { values: number[]; dates: string[] }) {
  const W = 500;
  const H = 160;
  const lo = 80;
  const x = (i: number) => 40 + (i * (W - 56)) / Math.max(1, values.length - 1);
  const y = (v: number) => 12 + ((100 - v) / (100 - lo)) * (H - 40);
  const pts = values.map((v, i) => `${x(i)},${y(Math.max(lo, v))}`).join(" ");
  const latest = values[values.length - 1];
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Accuracy by week. Latest week: ${Math.round(latest)}%. Lowest: ${Math.round(Math.min(...values))}%.`} className="w-full">
        <line x1="40" x2={W - 16} y1={y(90)} y2={y(90)} stroke="#a8392a" strokeDasharray="6 5" strokeWidth="2" />
        <text x={W - 16} y={y(90) + 20} textAnchor="end" fontSize="16" fill="#a8392a">
          90% pause line
        </text>
        <text x="34" y={y(100) + 6} textAnchor="end" fontSize="16" fill="#7a6574">
          100
        </text>
        <text x="34" y={y(80) + 6} textAnchor="end" fontSize="16" fill="#7a6574">
          80
        </text>
        <polyline points={pts} fill="none" stroke="#561840" strokeWidth="3" />
        <circle cx={x(values.length - 1)} cy={y(Math.max(lo, latest))} r="5" fill="#561840" />
        <text x="40" y={H - 4} fontSize="16" fill="#7a6574">
          {fmtDate(dates[0])}
        </text>
        <text x={W - 16} y={H - 4} textAnchor="end" fontSize="16" fill="#7a6574">
          {fmtDate(dates[dates.length - 1])}
        </text>
      </svg>
    </figure>
  );
}

const GROUPS: { o: Outcome; title: string; tone: "plain" | "teal" | "orchid" }[] = [
  { o: "open", title: "Still open", tone: "orchid" },
  { o: "sent", title: "Check-in sent", tone: "teal" },
  { o: "contact_logged", title: "Contact logged", tone: "teal" },
  { o: "snoozed", title: "Snoozed", tone: "plain" },
  { o: "dismissed", title: "Dismissed", tone: "plain" },
];

function BriefingEmail({ row }: { row: Row }) {
  const date = row.b.date;
  const comingUp = events.filter((e) => e.date && e.date >= date && e.date <= addDays(date, 14)).sort((a, b) => a.date!.localeCompare(b.date!));
  const noted = exceptions.filter((x) => x.week === date);
  const chaptersFlagged = new Set(row.items.map((i) => i.chapterId)).size;

  return (
    <div className="mx-auto max-w-[600px] overflow-hidden rounded-2xl border border-line bg-white">
      <div className="bg-cream px-8 py-8 text-center">
        <div className="flex justify-center">
          <Logo className="h-12" />
        </div>
        <p className="mt-4 font-display text-2xl text-plum">Your Monday briefing</p>
        <p className="text-muted">{fmtDate(date, { weekday: true, year: true })}</p>
      </div>
      <div className="space-y-6 px-8 py-6">
        <div className="grid grid-cols-3 gap-3 text-center">
          {[
            [row.made, "suggestions"],
            [chaptersFlagged, "chapters"],
            [row.actions, "actions taken"],
          ].map(([n, l]) => (
            <div key={l} className="rounded-xl bg-paper p-3">
              <p className="font-display text-3xl font-semibold text-plum">{n}</p>
              <p>{l}</p>
            </div>
          ))}
        </div>
        <section>
          <h3 className="mb-2 text-xl font-semibold">Coming Up</h3>
          {comingUp.length === 0 ? (
            <p className="text-muted">No chapter events in the next two weeks.</p>
          ) : (
            <ul className="space-y-1">
              {comingUp.slice(0, 6).map((e) => (
                <li key={e.id}>
                  {fmtDate(e.date)}: {e.title} {e.status === "cancelled" && <Tag tone="coral">Cancelled</Tag>}
                </li>
              ))}
            </ul>
          )}
        </section>
        <Link href="/" className={`${btn.primary} w-full py-3 text-lg`}>
          Draft messages <span aria-hidden>↗</span>
        </Link>
        <section>
          <h3 className="mb-2 text-xl font-semibold">Status Check</h3>
          {GROUPS.map((g) => {
            const items = row.items.filter((i) => i.outcome === g.o);
            if (!items.length) return null;
            return (
              <div key={g.o} className="mb-4">
                <p className="mb-1">
                  <Tag tone={g.tone}>
                    {g.title} ({items.length})
                  </Tag>
                </p>
                <ul className="space-y-1 pl-2">
                  {items.map((i) => (
                    <li key={i.id}>
                      <span className="font-semibold">{chapterById[i.chapterId].name}</span>: {label(i.type)}
                      {i.inaccurate && <span className="text-muted"> (reported as inaccurate)</span>}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
        {noted.length > 0 && (
          <section className="border-t border-line pt-4">
            <h3 className="mb-2 text-xl font-semibold">Noted, Not Acted On</h3>
            <ul className="space-y-1">
              {noted.map((n, i) => (
                <li key={i}>
                  {chapterById[n.chapterId].name}: {n.note}
                </li>
              ))}
            </ul>
          </section>
        )}
        {row.b.source === "simulated" && <p className="text-muted">Rebuilt from the demo history, in the same layout as the live email.</p>}
      </div>
    </div>
  );
}

function ContactLog() {
  const { contacts } = useStore();
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [limit, setLimit] = useState(40);
  const list = contacts.filter((c) => filter === "all" || c.chapterId === filter);
  return (
    <Card
      title="Contact Log"
      action={
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2">
            <span className="text-muted">Chapter</span>
            <select className={`${inputCls} w-auto`} value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All chapters</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className={btn.primary} onClick={() => setOpen(true)}>
            Log a contact
          </button>
        </div>
      }
    >
      {list.length === 0 ? (
        <Empty>No contacts logged for this chapter yet.</Empty>
      ) : (
        <>
          <table className="w-full text-left">
            <thead className="border-b-2 border-line">
              <tr>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Chapter</th>
                <th className="px-3 py-2">Channel</th>
                <th className="px-3 py-2">Staff</th>
                <th className="px-3 py-2">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.slice(0, limit).map((c) => (
                <tr key={c.id}>
                  <td className="whitespace-nowrap px-3 py-2">{fmtDate(c.date, { year: true })}</td>
                  <td className="px-3 py-2">
                    <Link href={`/chapters/${c.chapterId}`} className="text-plum underline-offset-4 hover:underline">
                      {chapterById[c.chapterId].name}
                    </Link>
                  </td>
                  <td className="px-3 py-2">{c.channel}</td>
                  <td className="px-3 py-2">{c.staff}</td>
                  <td className="px-3 py-2">{c.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {list.length > limit && (
            <button type="button" className={`${btn.secondary} mt-4`} onClick={() => setLimit((l) => l + 40)}>
              Show more ({list.length - limit} left)
            </button>
          )}
        </>
      )}
      <LogContactDialog open={open} onClose={() => setOpen(false)} />
    </Card>
  );
}
