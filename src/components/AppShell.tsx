"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { Logo } from "./ui";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/chapters", label: "Chapters" },
  { href: "/impact", label: "Aurelle Impact" },
  { href: "/briefings", label: "Past Briefings" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { ready, state, toasts, signOut } = useStore();
  const bare = pathname === "/login" || pathname.startsWith("/impact/report");
  const isPublic = pathname === "/login" || pathname === "/about";

  useEffect(() => {
    if (ready && !state.signedIn && !isPublic) router.replace("/login");
  }, [ready, state.signedIn, isPublic, router]);

  const toastRegion = (
    <div aria-live="polite" className="no-print pointer-events-none fixed bottom-24 left-1/2 z-[60] flex -translate-x-1/2 flex-col gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="rounded-xl bg-plum px-5 py-3 text-lg text-white shadow-lg">
          {t.text}
        </div>
      ))}
    </div>
  );

  if (bare) {
    return (
      <>
        {children}
        {toastRegion}
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      <header className="no-print">
        <div className="border-b border-line bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
            <Link href="/" aria-label="Aurelle home" className="shrink-0">
              <Logo className="h-9" />
            </Link>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-2 text-ink">
                <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-yellow font-semibold text-ink">
                  DS
                </span>
                Demo staff
              </span>
              <button
                type="button"
                className="rounded-lg px-2 py-1 text-muted underline-offset-4 hover:underline"
                onClick={() => {
                  signOut();
                  router.push("/login");
                }}
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
        <div className="bg-plum">
          <nav aria-label="Main" className="mx-auto flex max-w-7xl flex-wrap gap-2 px-6 py-2">
            {NAV.map((n) => {
              const active = n.href === "/" ? pathname === "/" || pathname.startsWith("/review") : pathname.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-lg px-4 py-2 font-display text-xl font-semibold ${active ? "bg-yellow text-plum" : "text-cream hover:bg-white/10"}`}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-6 py-8">
        {ready && (state.signedIn || isPublic) ? children : <p className="text-muted">Loading your week…</p>}
      </main>
      <footer className="no-print bg-plum text-cream">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-8 px-6 py-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/aurelle-logo-cream.svg" alt="Aurelle" className="h-8 w-auto" />
          <nav aria-label="Footer" className="flex flex-1 gap-6">
            <Link href="/about" className="text-cream underline-offset-4 hover:underline">
              About
            </Link>
            <Link href="/settings" className="text-cream underline-offset-4 hover:underline">
              Settings
            </Link>
          </nav>
          <span>© 2026</span>
        </div>
      </footer>
      {toastRegion}
    </div>
  );
}
