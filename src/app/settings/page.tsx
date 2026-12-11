"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { Card, btn } from "@/components/ui";

const RULES: { name: string; rule: string }[] = [
  { name: "Upcoming events", rule: "Flag when no upcoming event is listed. Events 0 to 3 days out are not flagged for promotion, since it's a bit late to help by then." },
  { name: "Event promotion", rule: "Flag when an event more than 3 days away has no mention in recent messages or newsletters." },
  { name: "Leadership", rule: "Flag open roles, missing names, or leader terms that ended more than 12 months ago." },
  { name: "Contact details", rule: "Flag when the page has no contact email or working social link." },
  { name: "Celebrations and help requests", rule: "Flag a recent chapter message that mentions an award or asks readers for help." },
];

export default function SettingsPage() {
  const { accuracy, toast } = useStore();
  const pct = accuracy.pct;
  // For the demo, the window can be edited and saved, but the flags shown are not recalculated.
  const [days, setDays] = useState(45);
  const [saved, setSaved] = useState(45);

  return (
    <div className="space-y-8">
      <h1 className="text-5xl font-semibold">Settings</h1>

      <Card title="Staff approve everything">
        <p className="text-lg">
          Aurelle only drafts. Nothing reaches a chapter until a staff member reads it and presses Send. Aurelle also never ranks chapters by urgency or health.
        </p>
      </Card>

      <section id="rules" className="scroll-mt-8">
        <Card title="Rules Aurelle uses">
          <ul className="divide-y divide-line">
            <li className="grid gap-2 py-3 md:grid-cols-[16rem_1fr_auto] md:items-center">
              <span className="font-semibold">Recent communication</span>
              <form
                className="flex flex-wrap items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!days || days < 7 || days > 180) return;
                  setSaved(days);
                  toast(`Saved! Aurelle will look back ${days} days starting next Monday.`);
                }}
              >
                <label htmlFor="comms-days">Flag when no dated message or newsletter shows on the chapter page in the last</label>
                <input
                  id="comms-days"
                  type="number"
                  min={7}
                  max={180}
                  value={days}
                  onChange={(e) => setDays(Number(e.target.value))}
                  className="w-20 rounded-lg border-2 border-line bg-white px-2 py-1 text-base text-ink focus:border-orchid-dark"
                />
                <span>days.</span>
                {days !== saved && (
                  <button type="submit" className={`${btn.primary} py-1`}>
                    Save
                  </button>
                )}
              </form>
              <span>
                <InUseToggle />
              </span>
            </li>
            {RULES.map((r) => (
              <li key={r.name} className="grid gap-2 py-3 md:grid-cols-[16rem_1fr_auto] md:items-center">
                <span className="font-semibold">{r.name}</span>
                <span>{r.rule}</span>
                <span>
                  <InUseToggle />
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <Card title="Accuracy meter">
        <p className="mb-4">
          {Math.round(pct * 10) / 10}% of drafts this year were not flagged as inaccurate ({accuracy.total - accuracy.inaccurate} of {accuracy.total}). If it drops under 90%, we pause and fix the
          rules before the next Monday.
        </p>
        <div
          className="relative h-8 w-full rounded-full bg-yellow"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pct)}
          aria-label="Accuracy"
        >
          <div className="h-full rounded-l-full bg-plum" style={{ width: `${pct}%` }} />
          <div className="absolute inset-y-[-8px] w-1 bg-coral-dark" style={{ left: "90%" }} aria-hidden />
        </div>
        <div className="relative mt-2 h-6">
          <span className="absolute -translate-x-1/2 text-coral-dark" style={{ left: "90%" }}>
            90% pause line
          </span>
        </div>
        <p className="mt-2 flex flex-wrap gap-6 text-muted">
          <span className="flex items-center gap-2">
            <span className="inline-block h-4 w-6 rounded bg-plum" aria-hidden /> Not flagged
          </span>
          <span className="flex items-center gap-2">
            <span className="inline-block h-4 w-6 rounded bg-yellow" aria-hidden /> Flagged as inaccurate
          </span>
        </p>
      </Card>
    </div>
  );
}

/** A switch drawn in the "on" position. For the demo it is a picture only and cannot be turned off. */
function InUseToggle() {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className="relative inline-block h-7 w-12 rounded-full bg-teal" aria-hidden>
        <span className="absolute right-1 top-1 h-5 w-5 rounded-full bg-white shadow" />
      </span>
      <span className="font-semibold text-teal">In use</span>
    </span>
  );
}
