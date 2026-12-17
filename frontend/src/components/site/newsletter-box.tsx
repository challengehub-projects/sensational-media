"use client";

import { useState } from "react";

export function NewsletterBox() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "ok" | "error">("idle");

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus("error");
      return;
    }
    setStatus("ok");
    setEmail("");
  }

  return (
    <section className="rounded-2xl border border-[#E11D2A]/15 bg-[#FFF8F8] p-6 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E11D2A]">Sunday gist, no spam</p>
      <h2 className="mt-2 text-2xl font-black tracking-tight text-zinc-950">Get the top 3 FUTO stories weekly</h2>
      <p className="mt-2 text-sm leading-6 text-zinc-600">
        Hot campus gist and Naija entertainment, delivered once a week. One click to unsubscribe.
      </p>
      <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="newsletter-email">Email address</label>
        <input
          id="newsletter-email"
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status !== "idle") setStatus("idle");
          }}
          placeholder="you@example.com"
          className="min-w-0 flex-1 rounded-full border border-black/10 bg-white px-4 py-3 text-sm outline-none focus:border-[#E11D2A]"
        />
        <button
          type="submit"
          className="rounded-full bg-[#E11D2A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#C51622]"
        >
          Subscribe free
        </button>
      </form>
      {status === "ok" && (
        <p className="mt-3 text-sm font-medium text-green-700">You&apos;re in. Watch your inbox on Sunday 🔥</p>
      )}
      {status === "error" && (
        <p className="mt-3 text-sm font-medium text-[#C51622]">Enter a valid email address.</p>
      )}
    </section>
  );
}
