"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { Card, Modal, Tag, btn } from "@/components/ui";

const RULES: { name: string; rule: string; proposed?: boolean }[] = [
  { name: "Recent communication", rule: "Flag when no dated message or newsletter shows on the chapter page in the last 45 days." },
  { name: "Upcoming events", rule: "Flag when no upcoming event is listed. Events 0 to 3 days out are not flagged for promotion, since it's a bit late to help by then." },
  { name: "Event promotion", rule: "Flag when an event more than 3 days away has no mention in recent messages or newsletters." },
  { name: "Leadership", rule: "Flag open roles, missing names, or leader terms that ended more than 12 months ago." },
  { name: "Contact details", rule: "Flag when the page has no contact email or working social link." },
  { name: "Celebrations and help requests", rule: "Flag a recent chapter message that mentions an award or asks readers for help." },
  { name: "New member recognition", rule: "Flag when new members in the last 30 days are a large share of total membership.", proposed: true },
  { name: "Membership support", rule: "Flag when total membership is down and no one joined in the last 30 days.", proposed: true },
];

export default function SettingsPage() {
  const { accuracy, reset } = useStore();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const pct = accuracy.pct;

  return (
    <div className="space-y-8">
      <h1 className="text-5xl font-semibold">Settings</h1>

      <Card title="Staff approve everything">
        <p className="text-lg">
          Aurelle only drafts. Nothing reaches a chapter until a staff member reads it and presses Send, and in this demo even Send stays put. Aurelle also never ranks chapters
          by urgency or health. Flags show up in plain date order.
        </p>
      </Card>

      <section id="rules" className="scroll-mt-8">
        <Card title="Rules Aurelle uses">
          <p className="-mt-2 mb-4 text-muted">Read-only for now. Want one changed? Tell the Aurelle team and we&apos;ll talk it through.</p>
          <ul className="divide-y divide-line">
            {RULES.map((r) => (
              <li key={r.name} className="grid gap-2 py-3 md:grid-cols-[16rem_1fr_auto] md:items-center">
                <span className="font-semibold">{r.name}</span>
                <span>{r.rule}</span>
                <span>{r.proposed ? <Tag tone="orchid">PROPOSED, not confirmed</Tag> : <Tag tone="teal">In use</Tag>}</span>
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
        <div className="relative h-8 w-full rounded-full bg-paper" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label="Accuracy">
          <div className="h-8 rounded-full bg-plum" style={{ width: `${pct}%` }} />
          <div className="absolute inset-y-[-6px] w-1 bg-coral-dark" style={{ left: "90%" }} aria-hidden />
        </div>
        <div className="relative mt-2 h-6">
          <span className="absolute -translate-x-1/2 text-coral-dark" style={{ left: "90%" }}>
            90% pause line
          </span>
        </div>
      </Card>

      <Card title="Reset demo">
        <p className="mb-4">Puts every draft, note and contact back the way it started. Handy before a fresh run-through.</p>
        <button type="button" className={btn.secondary} onClick={() => setConfirm(true)}>
          Reset demo
        </button>
      </Card>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Reset the demo?">
        <p className="mb-6">This clears everything you&apos;ve done in this browser and starts the week over.</p>
        <div className="flex justify-end gap-3">
          <button type="button" className={btn.secondary} onClick={() => setConfirm(false)}>
            Keep my changes
          </button>
          <button
            type="button"
            className={btn.primary}
            onClick={() => {
              reset();
              setConfirm(false);
              router.push("/");
            }}
          >
            Reset demo
          </button>
        </div>
      </Modal>
    </div>
  );
}
