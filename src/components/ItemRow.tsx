"use client";

import Link from "next/link";
import { chapterById, fmtDate, weeksFlagged, type Flag } from "@/lib/data";
import { useStore } from "@/lib/store";
import { Tag, btn } from "./ui";

/** One action item row, used for open and snoozed items on Home and on chapter pages. */
export function ItemRow({ f, showChapter = true }: { f: Flag; showChapter?: boolean }) {
  const { item } = useStore();
  const s = item(f.id);
  return (
    <li className="flex flex-wrap items-center gap-4 py-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {showChapter && <span className="text-lg font-semibold text-plum">{chapterById[f.chapterId].name}</span>}
          <Tag>{f.label}</Tag>
          {s.status === "snoozed" && <Tag tone="plain">Snoozed until {fmtDate(s.snoozeUntil)}</Tag>}
          {s.inaccurate && <Tag tone="orchid">Reported</Tag>}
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
  );
}
