"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { activityInLast90, addDays, chapters, fmtDate, TODAY } from "@/lib/data";
import { useStore } from "@/lib/store";
import { Card } from "@/components/ui";

type Key = "name" | "open" | "contacted" | "activity";

export default function ChaptersPage() {
  const { openItems, lastContacted } = useStore();
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: "name", dir: 1 });

  const rows = useMemo(() => {
    const r = chapters.map((c) => ({
      id: c.id,
      name: c.name,
      email: c.email,
      open: openItems.filter((f) => f.chapterId === c.id).length,
      contacted: lastContacted(c.id),
      activity: activityInLast90(c.id),
    }));
    const val = (x: (typeof r)[number]) => (sort.key === "name" ? x.name : sort.key === "contacted" ? x.contacted ?? "" : x[sort.key]);
    return r.sort((a, b) => {
      const va = val(a);
      const vb = val(b);
      return (va < vb ? -1 : va > vb ? 1 : a.name.localeCompare(b.name)) * sort.dir;
    });
  }, [openItems, lastContacted, sort]);
  const maxAct = Math.max(1, ...rows.map((r) => r.activity));

  const header = (key: Key, text: string) => {
    const active = sort.key === key;
    return (
      <th scope="col" aria-sort={active ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className="px-4 py-3 text-left">
        <button
          type="button"
          className="font-semibold text-plum underline-offset-4 hover:underline"
          onClick={() => setSort((s) => ({ key, dir: s.key === key ? ((s.dir * -1) as 1 | -1) : key === "name" ? 1 : -1 }))}
        >
          {text} {active ? (sort.dir === 1 ? "▲" : "▼") : <span className="text-muted">↕</span>}
        </button>
      </th>
    );
  };

  return (
    <div className="space-y-6">
      <h1 className="text-5xl font-semibold">Chapters</h1>
      <Card>
        <div className="mb-5 space-y-1 text-lg">
          <p>Select a chapter&apos;s name to see its open items, history, leaders, events and notes.</p>
          <p className="text-muted">
            Activity counts the chapter&apos;s own events, newsletters and chapter messages from the last 90 days ({fmtDate(addDays(TODAY, -90))} to {fmtDate(TODAY)}).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <caption className="sr-only">Chapter directory. Select a column heading to sort.</caption>
            <thead className="border-b-2 border-line">
              <tr>
                {header("name", "Chapter")}
                {header("open", "Open items")}
                {header("contacted", "Last contacted")}
                {header("activity", "Activity, last 90 days")}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-paper">
                  <td className="px-4 py-3">
                    <Link href={`/chapters/${r.id}`} className="text-lg font-semibold text-plum underline-offset-4 hover:underline">
                      {r.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{r.open}</td>
                  <td className="px-4 py-3">{r.contacted ? fmtDate(r.contacted, { year: true }) : "Not yet"}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="w-8 text-right">{r.activity}</span>
                      <span className="h-3 w-40 rounded-full bg-paper" aria-hidden>
                        <span className="block h-3 rounded-full bg-orchid" style={{ width: `${(100 * r.activity) / maxAct}%` }} />
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
