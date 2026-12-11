"use client";

import Link from "next/link";
import { Card, btn } from "@/components/ui";
import { ChaptersChart, CheckinsChart, MonthlyTable, ReengagedList, Tiles, useImpact } from "@/components/impact";

export default function ImpactPage() {
  const data = useImpact();
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-5xl font-semibold">Aurelle Impact</h1>
        </div>
        <Link href="/impact/report" className={btn.primary}>
          Create PDF report
        </Link>
      </div>
      <Tiles data={data} />
      <Card title="Check-ins sent by month">
        <CheckinsChart monthly={data.monthly} />
      </Card>
      <Card title="Chapters checked in with and re-engaged, by month">
        <p className="-mt-2 mb-3 text-muted">Out of 10 chapters. A chapter counts once a month, however many check-ins it got.</p>
        <ChaptersChart monthly={data.monthly} />
        <details className="mt-4">
          <summary className="cursor-pointer text-plum underline underline-offset-4">Show both charts as a table</summary>
          <div className="mt-3 max-w-2xl">
            <MonthlyTable monthly={data.monthly} />
          </div>
        </details>
      </Card>
      <Card title="Re-engaged chapters">
        <p className="-mt-2 mb-3 text-muted">After a check-in, these chapters had new activity within the following 30 days.</p>
        <div className="max-h-[420px] overflow-y-auto pr-2">
          <ReengagedList data={data} />
        </div>
      </Card>
    </div>
  );
}
