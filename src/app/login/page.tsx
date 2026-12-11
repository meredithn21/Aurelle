"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { Logo, btn, inputCls } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const { signIn } = useStore();
  const [emailVal, setEmail] = useState("demo@icaa.org");
  const [pw, setPw] = useState("demo-only");

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Logo className="h-9" />
          <a href="#signin" className="rounded-lg px-3 py-2 text-[19px] font-semibold text-plum underline-offset-4 hover:underline">
            Sign in
          </a>
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 py-16 md:grid-cols-[1.2fr_1fr]">
        <div>
          <div className="mb-6 h-3 w-24 rounded-full bg-yellow" aria-hidden />
          <h1 className="text-5xl font-semibold leading-tight md:text-6xl">Know Which Chapters Need a Hello This Week.</h1>
          <p className="mt-6 max-w-xl text-xl text-muted">
            Every Monday, Aurelle reads public chapter pages and drafts friendly check-ins, so you can spend your time on the conversations instead of the
            spreadsheet.
          </p>
        </div>
        <form
          id="signin"
          className="rounded-2xl border border-line bg-white p-8 shadow-sm"
          onSubmit={(e) => {
            e.preventDefault();
            signIn();
            router.push("/");
          }}
        >
          <h2 className="mb-6 text-3xl font-semibold">Sign In</h2>
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1 block font-semibold">Email</span>
              <input className={inputCls} type="email" value={emailVal} onChange={(e) => setEmail(e.target.value)} autoComplete="off" />
            </label>
            <label className="block">
              <span className="mb-1 block font-semibold">Password</span>
              <input className={inputCls} type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="off" />
            </label>
          </div>
          <button type="submit" className={`${btn.primary} mt-6 w-full py-3 text-lg`}>
            Sign in
          </button>
          <p className="mt-4 text-muted">Demo account, already filled in. Nothing to remember!</p>
        </form>
      </main>
      <footer className="bg-plum text-cream">
        <div className="mx-auto flex max-w-6xl items-center gap-8 px-6 py-5">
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
    </div>
  );
}
