"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Compass, LoaderCircle, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { useDemo } from "@/components/demo-provider";

type User = { id: string; name: string | null; email: string | null; provider?: string };

export default function SignInPage() {
  const { active, enterDemo, exitDemo } = useDemo();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me", { cache: "no-store" }).then(async (r) => {
      const data = await r.json() as { user: User | null; error?: string };
      if (!r.ok) throw new Error(data.error ?? "Account storage is unavailable right now.");
      if (alive) setUser(data.user);
    }).catch((error) => { if (alive) setNotice(error instanceof Error ? error.message : "We couldn’t check your sign-in status. Please try again."); }).finally(() => { if (alive) setLoading(false); });
    const params = new URLSearchParams(window.location.search);
    const status = params.get("status");
    if (status === "success") setNotice("Your Manus sign-in succeeded. We’re preparing your YatraMind account.");
    else if (status === "cancelled") setNotice("Sign-in was cancelled. You can try again or explore the demo.");
    else if (status && status !== "success") setNotice("Sign-in could not be completed. Please try again; your trip ideas are still here.");
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (active && user) exitDemo();
  }, [active, user, exitDemo]);

  async function startSignIn() {
    setSigningIn(true);
    setNotice("");
    try {
      const response = await fetch("/api/auth/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ origin: window.location.origin }) });
      const data = await response.json() as { authorizationUrl?: string; error?: string };
      if (!response.ok || !data.authorizationUrl) throw new Error(data.error ?? "Sign-in is not available right now.");
      window.location.assign(data.authorizationUrl);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Sign-in could not be started. Please retry.");
      setSigningIn(false);
    }
  }

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setNotice("You’re signed out. Your account-owned trips remain saved for your next sign-in.");
  }

  return <section className="page-wrap grid min-h-[650px] items-center gap-10 py-12 lg:grid-cols-[1fr_1fr] lg:py-16">
    <div className="mx-auto w-full max-w-[470px] rounded-[28px] border border-line/80 bg-ivory p-6 shadow-card sm:p-9">
      <Link href="/" aria-label="Back to home"><BrandMark /></Link>
      <div className="mt-9"><p className="eyebrow">A better journey begins here</p><h1 className="mt-2 text-3xl font-extrabold tracking-[-.05em] text-navy">Your next trip,<br />a little more together.</h1><p className="mt-3 text-sm leading-6 text-muted">Sign in to keep your plans, preferences, and saved places close at hand.</p></div>
      {notice && <div role="status" className="mt-5 rounded-2xl border border-teal/15 bg-teal-pale/60 px-4 py-3 text-xs leading-5 text-teal-deep">{notice}</div>}
      {loading ? <div className="mt-7 flex items-center gap-2 text-xs font-semibold text-muted"><LoaderCircle className="animate-spin" size={15} /> Checking your account…</div> : user ? <div className="mt-7 rounded-2xl border border-teal/20 bg-teal-pale/60 p-4"><div className="flex items-start gap-3"><CheckCircle2 size={19} className="mt-0.5 text-teal" /><div><p className="text-sm font-extrabold text-navy">Your YatraMind account is ready{user.name ? `, ${user.name}` : ""}.</p><p className="mt-1 text-xs leading-5 text-muted">You signed in with Manus. New trips you save are connected to this account and remain available when you sign in again.</p></div></div><div className="mt-4 flex flex-wrap gap-2"><Link href="/my-trips" className="rounded-full bg-teal px-4 py-2.5 text-xs font-bold text-white">Open my trips</Link><button type="button" onClick={signOut} className="rounded-full border border-line bg-white px-4 py-2.5 text-xs font-bold text-navy">Sign out</button></div></div> : <>
        <button type="button" disabled={signingIn} onClick={startSignIn} className="mt-7 flex w-full items-center justify-center gap-2 rounded-full bg-navy px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-navy-deep disabled:cursor-wait disabled:opacity-70">{signingIn ? <LoaderCircle className="animate-spin" size={17} /> : <LockKeyhole size={16} />} Continue with Manus</button>
        <p className="mt-3 text-center text-[10px] leading-5 text-muted">New to YatraMind? Your first successful Manus sign-in creates your YatraMind profile. It does not create a separate email/password account.</p>
        <div className="my-5 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[.12em] text-muted/75"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
        <Link href="/explore?demo=1" onClick={enterDemo} className="group flex w-full items-center justify-center gap-2 rounded-full border border-teal/25 bg-teal-pale/60 px-5 py-3.5 text-sm font-extrabold text-teal-deep transition hover:bg-teal-pale"><Sparkles size={16} /> Try the demo <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" /></Link>
        <p className="mt-3 text-center text-[10px] leading-5 text-muted">Demo uses sample trip details and saves edits only in this browser. It is not a signed-in account.</p>
      </>}
      {active && <div className="mt-5 rounded-xl bg-orange-pale/60 px-3.5 py-3 text-[11px] leading-5 text-[#80521e]">Demo mode is active. <button type="button" onClick={exitDemo} className="font-extrabold underline underline-offset-2">Exit demo</button> to keep account trips separate.</div>}
      <div className="mt-7 flex items-start gap-2 border-t border-line pt-5 text-[10px] leading-5 text-muted"><ShieldCheck size={14} className="mt-0.5 shrink-0 text-teal" /> Sign-in is handled securely by Manus. YatraMind does not ask for or store your Manus password.</div>
    </div>
    <div className="relative hidden min-h-[540px] overflow-hidden rounded-[30px] bg-navy lg:block">
      <Image src="/manus-storage/async-images/h5s31nVDfnbUDH3DgZGGmR/image-1.webp" alt="Travel scenery from mountains to a warm heritage city" width={1100} height={900} unoptimized className="absolute inset-0 h-full w-full object-cover opacity-80" />
      <div className="absolute inset-0 bg-gradient-to-t from-navy-deep/90 via-navy/20 to-navy/10" />
      <div className="absolute bottom-0 left-0 right-0 p-10 text-white"><span className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[.15em] text-[#bcf0e6]">Your travel, with more clarity</span><h2 className="mt-5 max-w-lg text-4xl font-extrabold leading-tight tracking-[-.05em]">A good plan gives you more room to wander.</h2><p className="mt-3 max-w-md text-sm leading-6 text-white/70">Bring your ideas, budget, and itinerary into one calm place. Keep your choices yours.</p><div className="mt-7 flex items-center gap-2 text-xs font-bold text-white/70"><Compass size={15} className="text-[#a3e5d8]" /> Discover · Plan · Explore</div></div>
    </div>
  </section>;
}
