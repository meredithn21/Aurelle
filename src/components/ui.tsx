"use client";

import { useEffect, useRef } from "react";

export function Logo({ className = "h-10" }: { className?: string }) {
  // The supplied logo file, used as is.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand/aurelle-logo.svg" alt="Aurelle" className={`${className} w-auto`} />;
}

const base = "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-base font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
export const btn = {
  primary: `${base} bg-plum text-white hover:bg-[#6d2152]`,
  secondary: `${base} border-2 border-plum bg-white text-plum hover:bg-cream`,
  quiet: `${base} text-plum underline-offset-4 hover:underline px-2`,
  accent: `${base} bg-yellow text-ink hover:bg-[#ffe14d]`,
};

export function Card({ title, children, className = "", action }: { title?: React.ReactNode; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={`rounded-2xl border border-line bg-white p-6 shadow-sm ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
          {title && <h2 className="text-2xl font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Tag({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "coral" | "orchid" | "teal" | "yellow" }) {
  const tones = {
    plain: "bg-paper text-ink border-line",
    coral: "bg-white text-coral-dark border-coral",
    orchid: "bg-white text-orchid-dark border-orchid",
    teal: "bg-white text-teal border-teal",
    yellow: "bg-yellow text-ink border-yellow",
  };
  return <span className={`inline-block whitespace-nowrap rounded-full border px-3 py-0.5 text-base ${tones[tone]}`}>{children}</span>;
}

export const PRIVACY_HELP = "Please leave out personal or private details.";

/** Accessible dialog: traps focus, closes on Escape, returns focus on close. */
export function Modal({
  open,
  onClose,
  title,
  children,
  side = false,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  side?: boolean;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const focusables = () =>
      Array.from(el?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])') ?? []).filter((x) => x.offsetParent !== null);
    (focusables()[0] ?? el)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
      }
      if (e.key === "Tab") {
        const f = focusables();
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className={`fixed inset-0 z-50 flex bg-ink/50 ${side ? "justify-end" : "items-center justify-center p-4"}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={
          side
            ? `h-full w-full ${wide ? "max-w-3xl" : "max-w-xl"} overflow-y-auto bg-white p-6 shadow-xl`
            : `max-h-[90vh] w-full ${wide ? "max-w-3xl" : "max-w-lg"} overflow-y-auto rounded-2xl bg-white p-6 shadow-xl`
        }
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-2xl font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className={btn.quiet} aria-label="Close">
            Close ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children, help }: { label: string; children: React.ReactNode; help?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block font-semibold text-ink">{label}</span>
      {children}
      {help && <span className="mt-1 block text-muted">{help}</span>}
    </label>
  );
}
export const inputCls = "w-full rounded-lg border-2 border-line bg-white px-3 py-2 text-base text-ink focus:border-orchid-dark";

export function Tabs<T extends string>({ tabs, active, onChange, label }: { tabs: { id: T; label: string }[]; active: T; onChange: (t: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="mb-6 flex gap-2 border-b-2 border-line">
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          type="button"
          aria-selected={active === t.id}
          id={`tab-${t.id}`}
          aria-controls={`panel-${t.id}`}
          onClick={() => onChange(t.id)}
          onKeyDown={(e) => {
            const i = tabs.findIndex((x) => x.id === t.id);
            if (e.key === "ArrowRight") onChange(tabs[(i + 1) % tabs.length].id);
            if (e.key === "ArrowLeft") onChange(tabs[(i - 1 + tabs.length) % tabs.length].id);
          }}
          className={`-mb-0.5 border-b-4 px-4 py-2 text-lg font-semibold ${active === t.id ? "border-orchid-dark text-plum" : "border-transparent text-muted hover:text-plum"}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-cream px-4 py-3 text-ink">{children}</p>;
}
