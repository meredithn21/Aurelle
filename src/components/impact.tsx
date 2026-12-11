"use client";

import { briefings, chapterById, fmtDate, impact, MONTHS, TODAY } from "@/lib/data";
import { useStore } from "@/lib/store";

export type Month = { month: number; checkins: number; checkedIn: number; reengaged: number };

export function useImpact() {
  const { state } = useStore();
  const live = briefings.find((b) => b.live);
  const liveSentItems = live ? live.items.filter((i) => state.items[i.id]?.status === "sent") : [];
  const liveResolved = live ? live.items.filter((i) => ["sent", "dismissed"].includes(state.items[i.id]?.status ?? "")).length : 0;
  const thisMonth = Number(TODAY.slice(5, 7));
  const monthly: Month[] = impact.monthly.map((m) => {
    const isNow = m.month === thisMonth;
    const checkedIn = new Set([...m.chaptersCheckedIn, ...(isNow ? liveSentItems.map((i) => i.chapterId) : [])]);
    return { month: m.month, checkins: m.checkins + (isNow ? liveSentItems.length : 0), checkedIn: checkedIn.size, reengaged: m.chaptersReengaged.length };
  });
  const checkins = monthly.reduce((s, m) => s + m.checkins, 0);
  const workedPct = checkins ? Math.round((impact.checkinsWorked / checkins) * 100) : 0;
  const resolved =
    briefings.filter((b) => !b.live).reduce((s, b) => s + b.items.filter((i) => ["sent", "contact_logged", "dismissed"].includes(i.outcome ?? "")).length, 0) + liveResolved;
  const chaptersReviewed = briefings.length * 10;
  const hoursLow = Math.round((chaptersReviewed * 7.5) / 60);
  const hoursHigh = Math.round((chaptersReviewed * 10) / 60);
  return { monthly, checkins, workedPct, resolved, reengaged: impact.reengaged, chaptersReviewed, hoursLow, hoursHigh };
}

export function Tiles({ data }: { data: ReturnType<typeof useImpact> }) {
  const tiles = [
    { n: data.checkins, label: "Check-ins sent this year", sub: "" },
    { n: `${data.workedPct}%`, label: "Check-ins followed by new chapter activity", sub: "(within 30 days)" },
    { n: data.resolved, label: "Flags resolved", sub: "(sent, logged or dismissed)" },
    { n: `${data.hoursLow} to ${data.hoursHigh} hours`, label: "Estimated staff time saved", sub: `(${data.chaptersReviewed} chapter reviews)` },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-2xl border border-line bg-white p-5 shadow-sm print:shadow-none">
          <div className="mb-2 h-2 w-12 rounded-full bg-yellow" aria-hidden />
          <p className="font-display text-4xl font-semibold text-plum">{t.n}</p>
          <p className="mt-1 text-ink">{t.label}</p>
          {t.sub && <p className="text-muted">{t.sub}</p>}
        </div>
      ))}
    </div>
  );
}

type Series = { key: "checkins" | "checkedIn" | "reengaged"; label: string; color: string };

/**
 * Monthly bar chart. Values show when a bar is hovered or focused (and always in print).
 * Keep width at or below the rendered pixel width so 16px labels never shrink.
 */
function BarChart({ id, title, desc, monthly, series, max: fixedMax, width = 960 }: { id: string; title: string; desc: string; monthly: Month[]; series: Series[]; max?: number; width?: number }) {
  const W = width;
  const H = 320;
  const pad = { l: 48, r: 16, t: 28, b: 44 };
  const max = fixedMax ?? Math.max(5, ...monthly.flatMap((m) => series.map((s) => m[s.key])));
  const ch = H - pad.t - pad.b;
  const slot = (W - pad.l - pad.r) / 12;
  const gap = 4;
  const bw = (slot * 0.76 - gap * (series.length - 1)) / series.length;
  const y = (v: number) => pad.t + ch - (v / max) * ch;
  const ticks = [0, Math.round(max / 2), max];
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={`${id}-title ${id}-desc`} className="w-full">
        <title id={`${id}-title`}>{title}</title>
        <desc id={`${id}-desc`}>{desc}</desc>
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
              {series.map((s, j) => {
                const v = m[s.key];
                const x = x0 + j * (bw + gap);
                return (
                  <g key={s.key} className="group outline-none" tabIndex={0} aria-label={`${MONTHS[i]}, ${s.label}: ${v}`}>
                    {/* A taller invisible target makes short bars easy to hover. */}
                    <rect x={x} y={pad.t} width={bw} height={ch} fill="transparent" />
                    <rect x={x} y={y(v)} width={bw} height={Math.max(0, pad.t + ch - y(v))} fill={s.color} rx="3" className="group-hover:opacity-85 group-focus:opacity-85" />
                    <text
                      x={x + bw / 2}
                      y={y(v) - 6}
                      textAnchor="middle"
                      fontSize="16"
                      fontWeight="600"
                      fill="#2a1626"
                      className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus:opacity-100 print:opacity-100"
                    >
                      {v}
                    </text>
                  </g>
                );
              })}
              <text x={pad.l + i * slot + slot / 2} y={H - 14} textAnchor="middle" fontSize="16" fill="#2a1626">
                {MONTHS[i]}
              </text>
            </g>
          );
        })}
      </svg>
      {series.length > 1 && (
        <figcaption className="mt-2 flex flex-wrap gap-6">
          {series.map((s) => (
            <span key={s.key} className="flex items-center gap-2">
              <span className="inline-block h-4 w-6 rounded" style={{ background: s.color }} aria-hidden /> {s.label}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}

export function CheckinsChart({ monthly, width }: { monthly: Month[]; width?: number }) {
  return (
    <BarChart
      id="checkins"
      title="Check-in messages sent by month, 2026"
      desc="Check-ins dip from May through July and rise in August and September. The table has the same numbers."
      monthly={monthly}
      series={[{ key: "checkins", label: "Check-ins sent", color: "#561840" }]}
      width={width}
    />
  );
}

export function ChaptersChart({ monthly, width }: { monthly: Month[]; width?: number }) {
  return (
    <BarChart
      id="chapters"
      title="Chapters checked in with, and chapters re-engaged, by month, 2026"
      desc="Out of 10 chapters. Re-engaged chapters are counted in the month of their check-in. The table has the same numbers."
      monthly={monthly}
      series={[
        { key: "checkedIn", label: "Chapters checked in with", color: "#561840" },
        { key: "reengaged", label: "Chapters re-engaged", color: "#ff8470" },
      ]}
      max={10}
      width={width}
    />
  );
}

export function MonthlyTable({ monthly }: { monthly: Month[] }) {
  return (
    <table className="w-full text-left">
      <caption className="mb-2 text-left font-semibold text-plum">Same numbers as a table</caption>
      <thead className="border-b-2 border-line">
        <tr>
          <th className="py-2 pr-4">Month</th>
          <th className="py-2 pr-4">Check-ins sent</th>
          <th className="py-2 pr-4">Chapters checked in with</th>
          <th className="py-2">Chapters re-engaged</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {monthly.map((m) => (
          <tr key={m.month}>
            <td className="py-1 pr-4">{MONTHS[m.month - 1]}</td>
            <td className="py-1 pr-4">{m.checkins}</td>
            <td className="py-1 pr-4">{m.checkedIn}</td>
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
          <span className="font-semibold text-plum">{chapterById[r.chapterId].name}</span>: check-in on {fmtDate(r.checkinDate)}, new activity on{" "}
          {fmtDate(r.activityDate)}.
        </li>
      ))}
    </ul>
  );
}
