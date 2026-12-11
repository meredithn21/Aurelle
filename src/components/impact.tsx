"use client";

import { briefings, chapterById, fmtDate, impact, MONTHS, TODAY } from "@/lib/data";
import { useStore } from "@/lib/store";

export function useImpact() {
  const { state } = useStore();
  const live = briefings.find((b) => b.live);
  const liveSent = live ? live.items.filter((i) => state.items[i.id]?.status === "sent").length : 0;
  const liveResolved = live ? live.items.filter((i) => ["sent", "dismissed"].includes(state.items[i.id]?.status ?? "")).length : 0;
  const monthly = impact.monthly.map((m) => ({ ...m, checkins: m.checkins + (m.month === Number(TODAY.slice(5, 7)) ? liveSent : 0) }));
  const checkins = monthly.reduce((s, m) => s + m.checkins, 0);
  const resolved =
    briefings.filter((b) => !b.live).reduce((s, b) => s + b.items.filter((i) => ["sent", "contact_logged", "dismissed"].includes(i.outcome ?? "")).length, 0) + liveResolved;
  const chaptersReviewed = briefings.length * 10;
  const hoursLow = Math.round((chaptersReviewed * 7.5) / 60);
  const hoursHigh = Math.round((chaptersReviewed * 10) / 60);
  return { monthly, checkins, resolved, reengaged: impact.reengaged, reengagedChapters: new Set(impact.reengaged.map((r) => r.chapterId)).size, chaptersReviewed, hoursLow, hoursHigh };
}

export function Tiles({ data }: { data: ReturnType<typeof useImpact> }) {
  const tiles = [
    { n: data.checkins, label: "Check-ins sent this year" },
    { n: data.reengaged.length, label: "Chapters re-engaged within 30 days after a check-in" },
    { n: data.resolved, label: "Flags resolved (sent, logged or dismissed)" },
    { n: `${data.hoursLow} to ${data.hoursHigh} hours`, label: `Estimated staff time saved (${data.chaptersReviewed} chapter reviews)` },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-2xl border border-line bg-white p-5 shadow-sm print:shadow-none">
          <div className="mb-2 h-2 w-12 rounded-full bg-yellow" aria-hidden />
          <p className="font-display text-4xl font-semibold text-plum">{t.n}</p>
          <p className="mt-1 text-ink">{t.label}</p>
        </div>
      ))}
    </div>
  );
}

/** Check-ins per month (solid bars) with re-engaged chapters per month (striped bars). Values are printed on the bars. */
export function MonthlyChart({ monthly, width = 960 }: { monthly: { month: number; checkins: number; reengaged: number }[]; width?: number }) {
  // Keep width at or below the rendered pixel width so 16px labels never shrink.
  const W = width;
  const H = 340;
  const pad = { l: 48, r: 16, t: 28, b: 44 };
  const max = Math.max(5, ...monthly.map((m) => m.checkins));
  const ch = H - pad.t - pad.b;
  const slot = (W - pad.l - pad.r) / 12;
  const bw = slot * 0.36;
  const y = (v: number) => pad.t + ch - (v / max) * ch;
  const ticks = [0, Math.round(max / 2), max];
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="chart-title chart-desc" className="w-full">
        <title id="chart-title">Check-in messages sent and chapters re-engaged, by month, 2026</title>
        <desc id="chart-desc">Check-ins dip from May through July and rise in August and September. The table below has the same numbers.</desc>
        <defs>
          <pattern id="stripes" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill="#ffd500" />
            <line x1="0" y1="0" x2="0" y2="8" stroke="#561840" strokeWidth="3" />
          </pattern>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#e8dfe3" />
            <text x={pad.l - 8} y={y(t) + 6} textAnchor="end" fontSize="16" fill="#6b5566">
              {t}
            </text>
          </g>
        ))}
        {monthly.map((m, i) => {
          const x0 = pad.l + i * slot + slot * 0.12;
          return (
            <g key={m.month}>
              <rect x={x0} y={y(m.checkins)} width={bw} height={Math.max(0, pad.t + ch - y(m.checkins))} fill="#561840" rx="3" />
              <text x={x0 + bw / 2} y={y(m.checkins) - 6} textAnchor="middle" fontSize="16" fill="#2a1626">
                {m.checkins}
              </text>
              <rect x={x0 + bw + 4} y={y(m.reengaged)} width={bw} height={Math.max(0, pad.t + ch - y(m.reengaged))} fill="url(#stripes)" stroke="#561840" rx="3" />
              <text x={x0 + bw * 1.5 + 4} y={y(m.reengaged) - 6} textAnchor="middle" fontSize="16" fill="#2a1626">
                {m.reengaged}
              </text>
              <text x={pad.l + i * slot + slot / 2} y={H - 14} textAnchor="middle" fontSize="16" fill="#2a1626">
                {MONTHS[i]}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-6">
        <span className="flex items-center gap-2">
          <span className="inline-block h-4 w-6 rounded bg-plum" aria-hidden /> Check-ins sent (solid)
        </span>
        <span className="flex items-center gap-2">
          <svg width="24" height="16" aria-hidden>
            <rect width="24" height="16" rx="3" fill="url(#stripes)" stroke="#561840" />
          </svg>
          Chapters re-engaged after a check-in (striped)
        </span>
      </figcaption>
    </figure>
  );
}

export function MonthlyTable({ monthly }: { monthly: { month: number; checkins: number; reengaged: number }[] }) {
  return (
    <table className="w-full text-left">
      <caption className="mb-2 text-left font-semibold text-plum">Same numbers as a table</caption>
      <thead className="border-b-2 border-line">
        <tr>
          <th className="py-2 pr-4">Month</th>
          <th className="py-2 pr-4">Check-ins sent</th>
          <th className="py-2">Chapters re-engaged</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {monthly.map((m) => (
          <tr key={m.month}>
            <td className="py-1 pr-4">{MONTHS[m.month - 1]}</td>
            <td className="py-1 pr-4">{m.checkins}</td>
            <td className="py-1">{m.reengaged}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ReengagedList({ data }: { data: ReturnType<typeof useImpact> }) {
  if (data.reengaged.length === 0) return <p>No re-engaged chapters yet this year.</p>;
  return (
    <ul className="divide-y divide-line">
      {[...data.reengaged].reverse().map((r) => (
        <li key={r.chapterId + r.activityDate} className="py-3">
          <span className="font-semibold text-plum">{chapterById[r.chapterId].name}</span>: quiet since {fmtDate(r.quietSince)}, check-in on {fmtDate(r.checkinDate)}, new activity on{" "}
          {fmtDate(r.activityDate)}.
        </li>
      ))}
    </ul>
  );
}
