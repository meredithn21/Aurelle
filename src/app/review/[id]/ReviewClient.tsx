"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addDays, chapterById, draftById, flagById, fmtDate, TODAY, WHY, weeksFlagged, type Evidence } from "@/lib/data";
import { useStore } from "@/lib/store";
import { SourceViewer } from "@/components/dialogs";
import { Card, Field, Modal, Tag, btn, inputCls } from "@/components/ui";

export default function ReviewClient({ id }: { id: string }) {
  const router = useRouter();
  const flag = flagById[id];
  const draft = draftById[id];
  const { item, saveDraft, send, dismiss, snooze, flagInaccurate } = useStore();
  const st = item(id);
  const [to, setTo] = useState(st.to ?? draft?.to ?? "");
  const [subject, setSubject] = useState(st.subject ?? draft?.subject ?? "");
  const [body, setBody] = useState(st.body ?? draft?.body ?? "");
  const [source, setSource] = useState<Evidence | null>(null);
  const [dialog, setDialog] = useState<null | "inaccurate" | "dismiss" | "snooze">(null);
  const [reportNote, setReportNote] = useState("");
  const [reported, setReported] = useState(false);
  const [noMonitor, setNoMonitor] = useState(false);
  const [snoozeChoice, setSnoozeChoice] = useState<"tomorrow" | "week" | "custom">("tomorrow");
  const [customDate, setCustomDate] = useState(addDays(TODAY, 3));

  if (!flag || !draft) {
    return (
      <Card title="We Couldn't Find That Draft">
        <Link href="/" className={btn.primary}>
          Back to Home
        </Link>
      </Card>
    );
  }
  const chapter = chapterById[flag.chapterId];
  const sent = st.status === "sent";
  const persist = (f: Partial<{ to: string; subject: string; body: string }>) => saveDraft(id, { to, subject, body, ...f });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/" className="text-plum underline-offset-4 hover:underline">
            ← Back to Home
          </Link>
          <h1 className="mt-2 text-4xl font-semibold">
            {chapter.name}: {flag.label}
          </h1>
          <p className="text-lg text-muted">
            {weeksFlagged(flag) > 1
              ? `First flagged ${fmtDate(flag.firstFlagged, { year: true })}, and still showing in the ${fmtDate(flag.week)} briefing`
              : `New in the ${fmtDate(flag.week, { year: true })} briefing`}
          </p>
        </div>
        <div className="flex gap-2">
          {sent && <Tag tone="teal">Sent (demo)</Tag>}
          {st.status === "dismissed" && <Tag>Dismissed</Tag>}
          {st.status === "snoozed" && <Tag>Snoozed until {fmtDate(st.snoozeUntil)}</Tag>}
          {st.inaccurate && <Tag tone="orchid">Reported as inaccurate</Tag>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>
          {sent ? (
            <p className="mb-5 rounded-lg bg-[#e6f2ef] px-4 py-3 font-semibold text-teal">Sent (demo) on {fmtDate(st.date, { year: true })}. Nothing actually left the building.</p>
          ) : (
            <p className="mb-5 font-bold tracking-wide text-coral-dark">DRAFT FOR ICAA STAFF REVIEW - NOT SENT</p>
          )}
          <div className="space-y-4">
            <label className="grid grid-cols-[5.5rem_1fr] items-center gap-3">
              <span className="font-semibold text-ink">To</span>
              <input className={inputCls} value={to} disabled={sent} onChange={(e) => setTo(e.target.value)} onBlur={() => persist({ to })} />
            </label>
            <div className="grid grid-cols-[5.5rem_1fr] items-center gap-3">
              <span className="font-semibold text-ink">From</span>
              <span className="px-3 text-ink">chapters@icaa.org</span>
            </div>
            <label className="grid grid-cols-[5.5rem_1fr] items-center gap-3">
              <span className="font-semibold text-ink">Subject</span>
              <input className={inputCls} value={subject} disabled={sent} onChange={(e) => setSubject(e.target.value)} onBlur={() => persist({ subject })} />
            </label>
            <Field label="Message">
              <textarea className={`${inputCls} leading-relaxed`} rows={12} value={body} disabled={sent} onChange={(e) => setBody(e.target.value)} onBlur={() => persist({ body })} />
            </Field>
          </div>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" className={btn.secondary} onClick={() => setDialog("snooze")} disabled={sent}>
              Snooze
            </button>
            <button type="button" className={btn.secondary} onClick={() => setDialog("dismiss")} disabled={sent || st.status === "dismissed"}>
              Dismiss
            </button>
            <button
              type="button"
              className={btn.primary}
              disabled={sent || !to.trim()}
              onClick={() => {
                send(id, { to, subject, body });
                router.push("/");
              }}
            >
              Send
            </button>
          </div>
          <div className="mt-4">
            <button type="button" className={btn.accent} onClick={() => { setReported(false); setReportNote(""); setDialog("inaccurate"); }} disabled={st.inaccurate}>
              Flag as inaccurate
            </button>
          </div>
          <p className="mt-4 text-muted">Send is a demo. It marks the item as sent and logs the contact. No email goes anywhere.</p>
        </Card>

        <div className="space-y-6">
          <Card title="Why This Was Flagged">
            <p>{WHY[flag.type] ?? flag.summary}</p>
          </Card>
          <Card title="Evidence">
            <ul className="space-y-3">
              {flag.evidence.map((ev, i) => (
                <li key={i} className="rounded-xl border border-line p-3">
                  <p className="text-ink">“{ev.quote}”</p>
                  <p className="mt-1 text-muted">
                    {ev.sourceType} · {fmtDate(ev.date, { year: true })}
                  </p>
                  <button type="button" className={`${btn.quiet} mt-1 px-0 underline`} onClick={() => setSource(ev)}>
                    View source
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          {draft.staffNote && (
            <section className="rounded-2xl border border-line bg-[#f1eef0] p-6">
              <h2 className="mb-2 text-xl font-semibold">For Staff</h2>
              <p className="text-ink">{draft.staffNote}</p>
              <p className="mt-2 text-muted">Not part of the email.</p>
            </section>
          )}
        </div>
      </div>

      <SourceViewer evidence={source} onClose={() => setSource(null)} />

      <Modal open={dialog === "inaccurate"} onClose={() => setDialog(null)} title="Flag as Inaccurate">
        {reported ? (
          <div className="space-y-4">
            <p className="text-lg">Thank you for reporting this! Aurelle staff will review it.</p>
            <button type="button" className={btn.primary} onClick={() => setDialog(null)}>
              Close
            </button>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              flagInaccurate(id, reportNote.trim());
              setReported(true);
            }}
          >
            <p>Something off? Tell us more. We&apos;ll review and improve.</p>
            <Field label="Notes (optional)" help="Please leave out personal or private details.">
              <textarea className={inputCls} rows={3} value={reportNote} onChange={(e) => setReportNote(e.target.value)} />
            </Field>
            <div className="flex justify-end gap-3">
              <button type="button" className={btn.secondary} onClick={() => setDialog(null)}>
                Cancel
              </button>
              <button type="submit" className={btn.primary}>
                Submit report
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={dialog === "dismiss"} onClose={() => setDialog(null)} title="Dismiss This Item?">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            dismiss(id);
            setDialog(null);
            router.push(noMonitor ? "/settings#rules" : "/");
          }}
        >
          <p>It will leave your open list. You can still find it in Past Briefings.</p>
          <label className="flex items-center gap-3">
            <input type="checkbox" className="h-5 w-5 accent-plum" checked={noMonitor} onChange={(e) => setNoMonitor(e.target.checked)} />
            I don&apos;t want to monitor this.
          </label>
          <div className="flex justify-end gap-3">
            <button type="button" className={btn.secondary} onClick={() => setDialog(null)}>
              Cancel
            </button>
            <button type="submit" className={btn.primary}>
              Dismiss
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={dialog === "snooze"} onClose={() => setDialog(null)} title="Snooze">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const until = snoozeChoice === "tomorrow" ? addDays(TODAY, 1) : snoozeChoice === "week" ? addDays(TODAY, 7) : customDate;
            if (!until || until <= TODAY) return;
            snooze(id, until);
            setDialog(null);
            router.push("/");
          }}
        >
          <fieldset className="space-y-3">
            <legend className="mb-2 font-semibold">Remind me:</legend>
            {(
              [
                ["tomorrow", `Tomorrow (${fmtDate(addDays(TODAY, 1))})`],
                ["week", `Next week (${fmtDate(addDays(TODAY, 7))})`],
                ["custom", "Pick a date"],
              ] as const
            ).map(([v, l]) => (
              <label key={v} className="flex items-center gap-3">
                <input type="radio" name="snooze" className="h-5 w-5 accent-plum" checked={snoozeChoice === v} onChange={() => setSnoozeChoice(v)} />
                {l}
              </label>
            ))}
            {snoozeChoice === "custom" && (
              <input type="date" aria-label="Snooze until" className={inputCls} min={addDays(TODAY, 1)} value={customDate} onChange={(e) => setCustomDate(e.target.value)} required />
            )}
          </fieldset>
          <div className="flex justify-end gap-3">
            <button type="button" className={btn.secondary} onClick={() => setDialog(null)}>
              Cancel
            </button>
            <button type="submit" className={btn.primary}>
              Snooze
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
