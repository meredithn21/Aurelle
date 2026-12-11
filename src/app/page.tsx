"use client";

import Link from "next/link";
import { addDays, chapterById, events, fmtDate, TODAY } from "@/lib/data";
import { ItemRow } from "@/components/ItemRow";
import { useStore } from "@/lib/store";
import { Card, Empty, Tag } from "@/components/ui";

export default function HomePage() {
  const { openItems, snoozedItems, state } = useStore();
  const upcoming = events
    .filter((e) => e.date && e.date >= TODAY && e.date <= addDays(TODAY, 14))
    .sort((a, b) => a.date!.localeCompare(b.date!));
  const last5 = state.actions.slice(0, 5);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-lg text-muted">{fmtDate(TODAY, { weekday: true, year: true })}</p>
        <h1 className="text-5xl font-semibold">Good morning! Here&apos;s your week.</h1>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-8">
          <Card title="Open action items">
            {openItems.length === 0 ? (
              <Empty>All caught up! Go get a scoop of something nice.</Empty>
            ) : (
              <ul className="divide-y divide-line">
                {openItems.map((f) => (
                  <ItemRow key={f.id} f={f} />
                ))}
              </ul>
            )}
            {snoozedItems.length > 0 && (
              <details className="mt-4 border-t border-line pt-4">
                <summary className="cursor-pointer text-lg font-semibold text-plum">Snoozed ({snoozedItems.length})</summary>
                <ul className="divide-y divide-line">
                  {snoozedItems.map((f) => (
                    <ItemRow key={f.id} f={f} />
                  ))}
                </ul>
              </details>
            )}
          </Card>

          <Card title="Recent actions" action={<Link href="/briefings?tab=log" className="text-plum underline underline-offset-4">Full log</Link>}>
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
      </div>
    </div>
  );
}
