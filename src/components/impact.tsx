"use client";

import { briefings, chapterById, chapters, fmtDate, impact, MONTHS, TODAY } from "@/lib/data";
import { useStore } from "@/lib/store";

export type Month = { month: number; checkins: number; staffLogged: number; checkedIn: number; reengaged: number };

export function useImpact() {
  const { state } = useStore();
  const live = briefings.find((b) => b.live);
  const liveSentItems = live ? live.items.filter((i) => state.items[i.id]?.status === "sent") : [];
  const liveLogged = state.contacts.filter((c) => c.channel !== "Aurelle email");
  const liveResolved = live ? live.items.filter((i) => ["sent", "dismissed"].includes(state.items[i.id]?.status ?? "")).length : 0;
  const thisMonth = Number(TODAY.slice(5, 7));
  const monthly: Month[] = impact.monthly.map((m) => {
    const isNow = m.month === thisMonth;
    const checkedIn = new Set([...m.chaptersCheckedIn, ...(isNow ? [...liveSentItems, ...liveLogged].map((i) => i.chapterId) : [])]);
    return {
      month: m.month,
      checkins: m.checkins + (isNow ? liveSentItems.length : 0),
      staffLogged: m.staffLogged + (isNow ? liveLogged.length : 0),
      checkedIn: checkedIn.size,
      reengaged: m.chaptersReengaged.length,
    };
  });
  const sent = monthly.reduce((s, m) => s + m.checkins, 0);
  const logged = monthly.reduce((s, m) => s + m.staffLogged, 0);
  const total = sent + logged;
  const workedPct = total ? Math.round((impact.checkinsWorked / total) * 100) : 0;
  const perChapter = chapters.map((c) => {
    const base = impact.perChapter[c.id] ?? { aurelle: 0, staff: 0 };
    const aurelle = base.aurelle + liveSentItems.filter((i) => i.chapterId === c.id).length;
    const staff = base.staff + liveLogged.filter((x) => x.chapterId === c.id).length;
    return { id: c.id, name: c.name, aurelle, staff, total: aurelle + staff };
  });
  const resolved =
    briefings.filter((b) => !b.live).reduce((s, b) => s + b.items.filter((i) => ["sent", "contact_logged", "dismissed"].includes(i.outcome ?? "")).length, 0) + liveResolved;
  const chaptersReviewed = briefings.length * 10;
  const hoursLow = Math.round((chaptersReviewed * 7.5) / 60);
  const hoursHigh = Math.round((chaptersReviewed * 10) / 60);
  return { monthly, sent, logged, total, workedPct, perChapter, resolved, reengaged: impact.reengaged, chaptersReviewed, hoursLow, hoursHigh };
}

export function Tiles({ data }: { data: ReturnType<typeof useImpact> }) {
  const tiles = [
    { n: data.total, label: "Check-ins this year", sub: `(${data.sent} sent in Aurelle, ${data.logged} logged by staff)` },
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

type Series = { key: "checkins" | "staffLogged" | "checkedIn" | "reengaged"; label: string; color: string; ink: string };

/**
 * Monthly bar chart, grouped or stacked. Values show when a bar is hovered or focused,
 * always in print, and always when showValues is set (the PDF report).
 * Keep width at or below the rendered pixel width so 16px labels never shrink.
 */
function BarChart({
  id,
  title,
  desc,
  monthly,
  series,
  stacked = false,
  max: fixedMax,
  width = 960,
  showValues = false,
  legend = true,
}: {
  id: string;
  title: string;
  desc: string;
  monthly: Month[];
  series: Series[];
  stacked?: boolean;
  max?: number;
  width?: number;
  showValues?: boolean;
  legend?: boolean;
}) {
  const W = width;
  const H = 320;
  const pad = { l: 48, r: 16, t: 28, b: 44 };
  const val = (m: Month, s: Series) => m[s.key];
  const max = fixedMax ?? Math.max(5, ...monthly.map((m) => (stacked ? series.reduce((t, s) => t + val(m, s), 0) : Math.max(...series.map((s) => val(m, s))))));
  const ch = H - pad.t - pad.b;
  const slot = (W - pad.l - pad.r) / 12;
  const gap = 4;
  const cols = stacked ? 1 : series.length;
  const bw = stacked ? slot * 0.6 : (slot * 0.76 - gap * (cols - 1)) / cols;
  const y = (v: number) => pad.t + ch - (v / max) * ch;
  const h = (v: number) => (v / max) * ch;
  const ticks = [0, Math.round(max / 2), max];
  const reveal = showValues ? "" : "opacity-0 group-hover:opacity-100 group-focus:opacity-100 print:opacity-100";
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={`${id}-title ${id}-desc`} className="w-full">
        <title id={`${id}-title`}>{title}</title>
        <desc id={`${id}-desc`}>{desc}</desc>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="#e8dfe3" />
            <text x={pad.l - 8} y={y(t) + 6} textAnchor="end" fontSize="16" fill="#7a6574">
              {t}
            </text>
          </g>
        ))}
        {monthly.map((m, i) => {
          const left = pad.l + i * slot;
          if (stacked) {
            const x = left + (slot - bw) / 2;
            let base = 0;
            const total = series.reduce((t, s) => t + val(m, s), 0);
            const clip = `${id}-clip-${m.month}`;
            return (
              <g key={m.month}>
                <clipPath id={clip}>
                  <rect x={x} y={y(total)} width={bw} height={Math.max(0, h(total))} rx="3" />
                </clipPath>
                <g className="group outline-none" tabIndex={0} aria-label={`${MONTHS[i]}: ${series.map((s) => `${s.label} ${val(m, s)}`).join(", ")}`}>
                  <rect x={x} y={pad.t} width={bw} height={ch} fill="transparent" />
                  {series.map((s) => {
                    const v = val(m, s);
                    const top = y(base + v);
                    const seg = (
                      <g key={s.key}>
                        <rect x={x} y={top} width={bw} height={Math.max(0, h(v))} fill={s.color} clipPath={`url(#${clip})`} />
                        {h(v) >= 22 && (
                          <text x={x + bw / 2} y={top + h(v) / 2 + 6} textAnchor="middle" fontSize="16" fontWeight="600" fill={s.ink} className={`pointer-events-none ${reveal}`}>
                            {v}
                          </text>
                        )}
                      </g>
                    );
                    base += v;
                    return seg;
                  })}
                  <text x={x + bw / 2} y={y(total) - 6} textAnchor="middle" fontSize="16" fontWeight="600" fill="#2a1626" className={`pointer-events-none ${reveal}`}>
                    {total}
                  </text>
                </g>
                <text x={left + slot / 2} y={H - 14} textAnchor="middle" fontSize="16" fill="#2a1626">
                  {MONTHS[i]}
                </text>
              </g>
            );
          }
          const x0 = left + slot * 0.12;
          return (
            <g key={m.month}>
              {series.map((s, j) => {
                const v = val(m, s);
                const x = x0 + j * (bw + gap);
                return (
                  <g key={s.key} className="group outline-none" tabIndex={0} aria-label={`${MONTHS[i]}, ${s.label}: ${v}`}>
                    {/* A taller invisible target makes short bars easy to hover. */}
                    <rect x={x} y={pad.t} width={bw} height={ch} fill="transparent" />
                    <rect x={x} y={y(v)} width={bw} height={Math.max(0, h(v))} fill={s.color} rx="3" />
                    <text x={x + bw / 2} y={y(v) - 6} textAnchor="middle" fontSize="16" fontWeight="600" fill="#2a1626" className={`pointer-events-none ${reveal}`}>
                      {v}
                    </text>
                  </g>
                );
              })}
              <text x={left + slot / 2} y={H - 14} textAnchor="middle" fontSize="16" fill="#2a1626">
                {MONTHS[i]}
              </text>
            </g>
          );
        })}
      </svg>
      {legend && (
        <figcaption className="mt-2">
          <Legend series={series} />
        </figcaption>
      )}
    </figure>
  );
}

const PLUM = { color: "#561840", ink: "#ffffff" };
const CORAL = { color: "#ff8470", ink: "#2a1626" };
export const CHECKIN_SERIES: Series[] = [
  { key: "checkins", label: "Sent in Aurelle", ...PLUM },
  { key: "staffLogged", label: "Logged by staff", ...CORAL },
];
export const CHAPTER_SERIES: Series[] = [
  { key: "checkedIn", label: "Chapters with a check-in", ...PLUM },
  { key: "reengaged", label: "Chapters re-engaged within 30 days", ...CORAL },
];

/** Color key for a chart. */
export function Legend({ series }: { series: Series[] }) {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-1">
      {series.map((s) => (
        <span key={s.key} className="flex items-center gap-2 text-ink">
          <span className="inline-block h-4 w-6 rounded" style={{ background: s.color }} aria-hidden /> {s.label}
        </span>
      ))}
    </div>
  );
}

export function CheckinsChart({ monthly, width, showValues, legend }: { monthly: Month[]; width?: number; showValues?: boolean; legend?: boolean }) {
  return (
    <BarChart
      id="checkins"
      title="Check-Ins by Month, 2026, Sent in Aurelle and Logged by Staff"
      desc="Stacked bars. Check-ins dip from May through July and rise in August and September."
      monthly={monthly}
      stacked
      series={CHECKIN_SERIES}
      width={width}
      showValues={showValues}
      legend={legend}
    />
  );
}

export function ChaptersChart({ monthly, width, showValues, legend }: { monthly: Month[]; width?: number; showValues?: boolean; legend?: boolean }) {
  return (
    <BarChart
      id="chapters"
      title="Chapters with a Check-In, and Chapters Re-Engaged, by Month, 2026"
      desc="Out of 10 chapters. Re-engaged chapters are counted in the month of their check-in."
      monthly={monthly}
      series={CHAPTER_SERIES}
      max={10}
      width={width}
      showValues={showValues}
      legend={legend}
    />
  );
}

/** Check-ins per chapter, in alphabetical order. */
export function ChapterCheckins({ data }: { data: ReturnType<typeof useImpact> }) {
  return (
    <table className="w-full text-left">
      <thead className="border-b-2 border-line">
        <tr>
          <th className="py-2 pr-4">Chapter</th>
          <th className="py-2 pr-4 text-right">Sent in Aurelle</th>
          <th className="py-2 pr-4 text-right">Logged by Staff</th>
          <th className="py-2 text-right">Total Check-Ins</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {[...data.perChapter]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((c) => (
            <tr key={c.id}>
              <td className="py-1 pr-4">{c.name}</td>
              <td className="py-1 pr-4 text-right">{c.aurelle}</td>
              <td className="py-1 pr-4 text-right">{c.staff}</td>
              <td className="py-1 text-right font-semibold">{c.total}</td>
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
