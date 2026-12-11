"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { Logo, btn } from "@/components/ui";
import { CHAPTER_SERIES, CHECKIN_SERIES, ChapterCheckins, ChaptersChart, CheckinsChart, Legend, Tiles, useImpact } from "@/components/impact";

export default function ReportPage() {
  const { ready, state } = useStore();
  const data = useImpact();
  if (!ready || !state.signedIn) return <p className="p-8 text-muted">Getting the report ready…</p>;

  return (
    <div className="bg-paper py-8 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-6 flex max-w-4xl justify-between px-6">
        <Link href="/impact" className={btn.secondary}>
          ← Back to Aurelle Impact
        </Link>
        <button type="button" className={btn.primary} onClick={() => window.print()}>
          Print or save as PDF
        </button>
      </div>
      <article className="print-page mx-auto max-w-4xl space-y-8 rounded-2xl border border-line bg-white p-10 shadow-sm">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b-4 border-yellow pb-6">
          <div>
            <Logo className="h-12" />
            <h1 className="mt-4 text-4xl font-semibold">Year-to-Date Report</h1>
            <p className="text-lg text-muted">Jan 1 to Dec 7, 2026 · Prepared for ICAA leadership</p>
          </div>
        </header>
        <Tiles data={data} />
        <section className="break-inside-avoid">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-2xl font-semibold">Check-Ins Sent by Month</h2>
            <Legend series={CHECKIN_SERIES} />
          </div>
          <CheckinsChart monthly={data.monthly} width={760} showValues legend={false} />
        </section>
        <section className="break-inside-avoid">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-2xl font-semibold">Chapters with a Check-In</h2>
            <Legend series={CHAPTER_SERIES} />
          </div>
          <ChaptersChart monthly={data.monthly} width={760} showValues legend={false} />
        </section>
        <section className="break-inside-avoid">
          <h2 className="mb-3 text-2xl font-semibold">Check-Ins by Chapter</h2>
          <p className="mb-3 text-muted">The number of check-ins is not a direct reflection of a chapter&apos;s health.</p>
          <div className="max-w-2xl">
            <ChapterCheckins data={data} />
          </div>
        </section>
        <section className="break-inside-avoid">
          <h2 className="mb-3 text-2xl font-semibold">How We Counted</h2>
          <ul className="list-disc space-y-1 pl-6">
            <li>Time saved is estimated at 7.5 to 10 minutes per chapter reviewed.</li>
            <li>Check-ins include messages sent in Aurelle and contacts staff logged themselves, such as calls and meetings.</li>
            <li>Re-engaged means new activity within 30 days after a check-in. In the chapters chart, a chapter counts once a month, in the month of its check-in.</li>
            <li>We say &quot;after a check-in&quot; on purpose. Chapters do plenty on their own, and we can&apos;t claim the credit.</li>
          </ul>
        </section>
        <footer className="border-t border-line pt-4 text-muted">Illustrative data.</footer>
      </article>
    </div>
  );
}
