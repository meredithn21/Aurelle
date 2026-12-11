"use client";

import Link from "next/link";
import { Card, btn } from "@/components/ui";
import { MonthlyChart, MonthlyTable, ReengagedList, Tiles, useImpact } from "@/components/impact";

export default function ImpactPage() {
  const data = useImpact();
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-5xl font-semibold">Aurelle Impact</h1>
          <p className="mt-2 max-w-3xl text-lg text-muted">What Aurelle has helped staff do this year. This page is about the tool, so it does not rank chapters.</p>
        </div>
        <Link href="/impact/report" className={btn.primary}>
          Create PDF report
        </Link>
      </div>
      <Tiles data={data} />
      <Card title="Check-ins and re-engagement by month">
        <p className="-mt-2 mb-4 text-muted">
          Many chapters take the summer off, so May to July is quiet. Then August and September get busy as chapters kick off their new year.
        </p>
        <MonthlyChart monthly={data.monthly} />
        <details className="mt-4">
          <summary className="cursor-pointer text-plum underline underline-offset-4">Show as a table</summary>
          <div className="mt-3 max-w-lg">
            <MonthlyTable monthly={data.monthly} />
          </div>
        </details>
      </Card>
      <Card title="Re-engaged chapters">
        <p className="-mt-2 mb-3 text-muted">Chapters that were quiet, got a check-in, then had new activity within 30 days after it.</p>
        <ReengagedList data={data} />
      </Card>
    </div>
  );
}
