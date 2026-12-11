"use client";

import { useState } from "react";
import { chapters, fmtDate, testSiteUrl, TODAY, type Evidence } from "@/lib/data";
import { useStore } from "@/lib/store";
import { Field, Modal, PRIVACY_HELP, btn, inputCls } from "./ui";

/** Source viewer: the quote, where it came from and when. */
export function SourceViewer({ evidence, onClose }: { evidence: Evidence | null; onClose: () => void }) {
  const link = evidence ? testSiteUrl(evidence.url) : null;
  return (
    <Modal open={!!evidence} onClose={onClose} title="Source" side>
      {evidence && (
        <div className="space-y-5">
          <blockquote className="rounded-xl border-l-8 border-yellow bg-cream px-5 py-4 text-xl text-ink">“{evidence.quote}”</blockquote>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
            <dt className="font-semibold">Source</dt>
            <dd>{evidence.sourceType}</dd>
            <dt className="font-semibold">Date</dt>
            <dd>{fmtDate(evidence.date, { year: true })}</dd>
          </dl>
          {link && (
            <a href={link} target="_blank" rel="noopener noreferrer" className={btn.secondary}>
              View on the ICAA test site ↗
            </a>
          )}
          <p className="text-muted">Aurelle reads public chapter pages only.</p>
        </div>
      )}
    </Modal>
  );
}

export const CHANNELS = ["Phone", "Email sent outside Aurelle", "In person or video", "Other"];

/** Shared Log a contact dialog. */
export function LogContactDialog({ open, onClose, chapterId }: { open: boolean; onClose: () => void; chapterId?: string }) {
  const { logContact } = useStore();
  const [form, setForm] = useState({ chapterId: chapterId ?? chapters[0].id, date: TODAY, channel: CHANNELS[0], staff: "", note: "" });
  const [error, setError] = useState("");
  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Modal open={open} onClose={onClose} title="Log a contact">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.staff.trim() || !form.note.trim()) {
            setError("Please add who reached out and a short note.");
            return;
          }
          logContact({ chapterId: form.chapterId, date: form.date, channel: form.channel, staff: form.staff.trim(), note: form.note.trim() });
          setForm((f) => ({ ...f, staff: "", note: "" }));
          setError("");
          onClose();
        }}
      >
        <Field label="Chapter">
          <select className={inputCls} value={form.chapterId} onChange={(e) => set("chapterId", e.target.value)} disabled={!!chapterId}>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Date">
            <input type="date" className={inputCls} value={form.date} max={TODAY} onChange={(e) => set("date", e.target.value)} required />
          </Field>
          <Field label="Channel">
            <select className={inputCls} value={form.channel} onChange={(e) => set("channel", e.target.value)}>
              {CHANNELS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Staff first name or role">
          <input className={inputCls} value={form.staff} onChange={(e) => set("staff", e.target.value)} placeholder="Jordan" />
        </Field>
        <Field label="Short note" help={PRIVACY_HELP}>
          <textarea className={inputCls} rows={3} value={form.note} onChange={(e) => set("note", e.target.value)} placeholder="Quick call about the January social." />
        </Field>
        {error && <p className="text-coral-dark">{error}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" className={btn.secondary} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={btn.primary}>
            Save contact
          </button>
        </div>
      </form>
    </Modal>
  );
}
