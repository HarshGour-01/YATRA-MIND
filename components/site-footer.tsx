import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";

const groups = [
  { title: "Plan", links: [["AI Planner", "/assistant"], ["Budget planner", "/budget"], ["My trips", "/my-trips"]] },
  { title: "Discover", links: [["Destinations", "/explore"], ["Food discovery", "/food"], ["Shopping", "/shopping"], ["Local Market Explorer", "/market"], ["Community", "/community"]] },
  { title: "YatraMind", links: [["About", "/#about"], ["Help Centre", "/sign-in"], ["Contact", "/sign-in"]] }
];

export function SiteFooter() {
  return <footer className="mt-20 bg-navy-deep text-white">
    <div className="page-wrap grid gap-10 py-12 md:grid-cols-[1.5fr_2fr] md:py-16">
      <div>
        <BrandMark light />
        <p className="mt-5 max-w-xs text-sm leading-6 text-white/60">A little more clarity before the journey, and a lot more room to enjoy it.</p>
        <Link href="/plan-trip" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#9de0d4] hover:text-white">Plan your next journey <ArrowUpRight size={15} /></Link>
      </div>
      <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
        {groups.map((group) => <div key={group.title}><h3 className="mb-4 text-[11px] font-extrabold uppercase tracking-[.16em] text-white/40">{group.title}</h3><ul className="space-y-3">{group.links.map(([label, href]) => <li key={href + label}><Link className="text-sm text-white/75 transition hover:text-white" href={href}>{label}</Link></li>)}</ul></div>)}
      </div>
    </div>
    <div className="border-t border-white/10"><div className="page-wrap flex flex-col gap-2 py-5 text-[11px] text-white/45 sm:flex-row sm:items-center sm:justify-between"><span>© 2026 YatraMind. Think less. Explore more.</span><span>Sample recommendations are clearly marked; live data depends on connected providers.</span></div></div>
  </footer>;
}
