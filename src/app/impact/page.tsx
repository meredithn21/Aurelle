"use client";

import Link from "next/link";
import { Card, btn } from "@/components/ui";
import { CHAPTER_SERIES, CHECKIN_SERIES, ChaptersChart, CheckinsChart, Legend, ReengagedList, Tiles, useImpact } from "@/components/impact";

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
      <Card title="Check-Ins Sent by Month" action={<Legend series={CHECKIN_SERIES} />}>
        <CheckinsChart monthly={data.monthly} legend={false} />
      </Card>
      <Card title="Chapters with a Check-In" action={<Legend series={CHAPTER_SERIES} />}>
        <ChaptersChart monthly={data.monthly} legend={false} />
      </Card>
      <Card title="Re-Engaged Chapters">
        <p className="-mt-2 mb-3 text-muted">After a check-in, these chapters had new activity within the following 30 days.</p>
        <div className="max-h-[420px] overflow-y-auto pr-2">
          <ReengagedList data={data} />
        </div>
      </Card>
    </div>
  );
}
