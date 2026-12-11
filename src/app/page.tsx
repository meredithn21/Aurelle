"use client";

import Link from "next/link";
import { addDays, chapterById, events, fmtDate, TODAY, weeksFlagged } from "@/lib/data";
import { useStore } from "@/lib/store";
import { Card, Empty, Tag, btn } from "@/components/ui";

export default function HomePage() {
  const { openItems, snoozedItems, item, state } = useStore();
  const upcoming = events
    .filter((e) => e.date && e.date >= TODAY && e.date <= addDays(TODAY, 14))
    .sort((a, b) => a.date!.localeCompare(b.date!));
  const last5 = state.actions.slice(0, 5);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-lg text-muted">{fmtDate(TODAY, { weekday: true, year: true })}</p>
        <h1 className="text-5xl font-semibold">Good morning! Here&apos;s your week.</h1>
        <p className="mt-2 max-w-3xl text-lg text-muted">
          {openItems.length
            ? openItems.length === 1
              ? "1 thing from this Monday's briefing could use a look. Everything carried over from earlier weeks is handled. Nice work!"
              : `${openItems.length} things from this Monday's briefing could use a look. They're in the order they were first flagged, oldest first, so start at the top.`
            : "Everything from this Monday's briefing is handled."}
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
        <Card title="Open action items" className="lg:row-span-2">
          {openItems.length === 0 ? (
            <Empty>All caught up! Go get a scoop of something nice.</Empty>
          ) : (
            <ul className="divide-y divide-line">
              {openItems.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center gap-4 py-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg font-semibold text-plum">{chapterById[f.chapterId].name}</span>
                      <Tag>{f.label}</Tag>
                      {item(f.id).inaccurate && <Tag tone="orchid">Reported</Tag>}
                    </div>
                    <p className="mt-1 text-ink">{f.summary}</p>
                    <p className="text-muted">
                      Flagged {fmtDate(f.firstFlagged, { year: true })}
                      {weeksFlagged(f) > 1 ? ` · in ${weeksFlagged(f)} weekly briefings` : " · new this week"}
                    </p>
                  </div>
                  <Link href={`/review/${f.id}`} className={btn.primary}>
                    Review draft
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {snoozedItems.length > 0 && (
            <details className="mt-6 rounded-xl bg-paper p-4">
              <summary className="cursor-pointer font-semibold text-plum">Snoozed ({snoozedItems.length})</summary>
              <ul className="mt-3 space-y-2">
                {snoozedItems.map((f) => (
                  <li key={f.id} className="flex flex-wrap justify-between gap-2">
                    <Link href={`/review/${f.id}`} className="text-plum underline underline-offset-4">
                      {chapterById[f.chapterId].name}: {f.label}
                    </Link>
                    <span className="text-muted">Back on {fmtDate(item(f.id).snoozeUntil, { year: true })}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </Card>

        <Card title="Upcoming events">
          <p className="-mt-2 mb-3 text-muted">Next 14 days, all chapters</p>
          {upcoming.length === 0 ? (
            <Empty>No events in the next two weeks.</Empty>
          ) : (
            <ul className="space-y-3">
              {upcoming.map((e) => (
                <li key={e.id} className="rounded-xl border border-line p-3">
                  <p className="font-semibold">{e.title.split(": ")[1]}</p>
                  <p className="text-muted">
                    <Link href={`/chapters/${e.chapterId}?tab=events`} className="text-plum underline-offset-4 hover:underline">
                      {chapterById[e.chapterId].name}
                    </Link>{" "}
                    · {fmtDate(e.date)}
                  </p>
                  <div className="mt-1 flex gap-2">
                    {e.status === "cancelled" && <Tag tone="coral">Cancelled</Tag>}
                    {e.lowPromotion && e.status === "scheduled" && <Tag tone="orchid">Low promotion</Tag>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Last 5 actions" action={<Link href="/briefings?tab=log" className="text-plum underline underline-offset-4">Full log</Link>}>
          {last5.length === 0 ? (
            <Empty>Nothing yet. Your first action will show up here.</Empty>
          ) : (
            <ul className="space-y-2">
              {last5.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-2">
                  <Tag tone={a.kind === "Sent" ? "teal" : a.kind === "Contact logged" ? "teal" : a.kind === "Flagged inaccurate" ? "orchid" : "plain"}>{a.kind}</Tag>
                  <span>
                    {chapterById[a.chapterId]?.name}: {a.text}
                  </span>
                  <span className="text-muted">{fmtDate(a.date)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
