"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

const links = [
  { label: "Home", href: "/" },
  { label: "Explore", href: "/explore" },
  { label: "AI Planner", href: "/assistant" },
  { label: "My Trips", href: "/my-trips" },
  { label: "Food", href: "/food" },
  { label: "Shopping", href: "/shopping" },
  { label: "Nearby", href: "/market" },
  { label: "Community", href: "/community" }
];

export function Navigation() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-navy/[.07] bg-cream/95 backdrop-blur-xl">
      <div className="page-wrap flex h-[76px] items-center justify-between gap-6">
        <Link href="/" aria-label="YatraMind home" onClick={close}><BrandMark compact /></Link>
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main navigation">
          {links.map((item) => {
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return <Link key={item.href} href={item.href} className={`relative py-2 text-[12px] font-bold transition-colors hover:text-teal ${active ? "text-navy" : "text-muted"}`}>
              {item.label}{active && <span className="absolute -bottom-[2px] left-0 right-0 h-[2px] rounded-full bg-teal" />}
            </Link>;
          })}
        </nav>
        <div className="hidden items-center gap-4 lg:flex">
          <Link href="/sign-in" className="text-[12px] font-bold text-navy transition-colors hover:text-teal">Sign in</Link>
          <Link href="/plan-trip" className="group inline-flex items-center gap-2 rounded-full bg-teal px-5 py-3 text-[12px] font-extrabold text-white shadow-[0_7px_18px_rgba(21,156,145,.18)] transition hover:-translate-y-0.5 hover:bg-teal-deep">Plan a trip <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></Link>
        </div>
        <button type="button" className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-navy lg:hidden" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} onClick={() => setOpen((value) => !value)}>{open ? <X size={19} /> : <Menu size={19} />}</button>
      </div>
      {open && <div className="border-t border-line bg-ivory px-4 pb-5 pt-2 shadow-card lg:hidden">
        <nav className="mx-auto flex max-w-lg flex-col" aria-label="Mobile navigation">
          {links.map((item) => <Link key={item.href} href={item.href} onClick={close} className={`border-b border-line/70 px-2 py-3.5 text-sm font-bold ${pathname === item.href ? "text-teal-deep" : "text-navy"}`}>{item.label}</Link>)}
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Link href="/sign-in" onClick={close} className="rounded-full border border-line px-4 py-3 text-center text-sm font-bold text-navy">Sign in</Link>
            <Link href="/plan-trip" onClick={close} className="rounded-full bg-teal px-4 py-3 text-center text-sm font-bold text-white">Plan a trip</Link>
          </div>
        </nav>
      </div>}
    </header>
  );
}
