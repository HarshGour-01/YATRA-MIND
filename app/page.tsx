"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronRight, Compass, MapPin, Plane, Sparkles, Wallet, Waves, Wind, Users, Utensils, Mountain, ShoppingBag, Route, Heart, Clock3 } from "lucide-react";
import { DataBadge } from "@/components/data-badge";
import { useDemo } from "@/components/demo-provider";

const heroImage = "/manus-storage/async-images/h5s31nVDfnbUDH3DgZGGmR/image-1.webp";
const places = [
  { name: "Manali", detail: "Pine trails & mountain air", region: "Himachal Pradesh", image: "/manus-storage/async-images/e8vklfFToESeoDlUPKsEbn/image-2.webp", temp: "Highlands" },
  { name: "Jaipur", detail: "Pink streets, timeless craft", region: "Rajasthan", image: "/manus-storage/async-images/e8vklfFToESeoDlUPKsEbn/image-1.webp", temp: "Culture" },
  { name: "Goa", detail: "Slow mornings by the sea", region: "Western India", image: "/manus-storage/async-images/e8vklfFToESeoDlUPKsEbn/image-3.webp", temp: "Coast" },
  { name: "Kerala", detail: "Backwaters & green horizons", region: "Southern India", image: "/manus-storage/async-images/e8vklfFToESeoDlUPKsEbn/image-4.webp", temp: "Nature" },
  { name: "Udaipur", detail: "Lakeside palaces at dusk", region: "Rajasthan", image: "/manus-storage/async-images/e8vklfFToESeoDlUPKsEbn/image-5.webp", temp: "Heritage" }
];
const features = [
  { icon: Sparkles, title: "AI travel planner", copy: "Share the feeling you’re after. Get a thoughtful starting point for the whole trip." },
  { icon: Wallet, title: "A budget that adds up", copy: "See the full journey in one place, from the ride out to the little extras." },
  { icon: Route, title: "Days with a good rhythm", copy: "Shape a day-by-day plan, then change it as your trip takes form." },
  { icon: Wind, title: "Plans with the weather in mind", copy: "When forecasts are available, spot outdoor plans that may need a backup." },
  { icon: Utensils, title: "Find your local favourite", copy: "Explore regional dishes and places to try, with source status made clear." },
  { icon: Compass, title: "Somewhere new, for you", copy: "Discover destinations around your budget, pace, and kind of adventure." }
];

export default function HomePage() {
  const router = useRouter();
  const { enterDemo, saveDemoTrip } = useDemo();
  const [departure, setDeparture] = useState("Mumbai");
  const [destination, setDestination] = useState("Jaipur");
  const [travellers, setTravellers] = useState("2");
  const [budget, setBudget] = useState("24000");

  function startDemoTrip(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    enterDemo();
    saveDemoTrip({ departure, destination, travellers: Math.max(1, Number(travellers) || 1), budget: Math.max(0, Number(budget) || 0) });
    router.push("/plan-trip");
  }

  function openDemo() {
    enterDemo();
  }

  return <>
    <section className="relative overflow-hidden pb-14 pt-10 md:pb-16 md:pt-16">
      <div className="page-wrap grid items-center gap-9 lg:grid-cols-[.93fr_1.07fr] lg:gap-8">
        <div className="relative z-10 max-w-[590px] animate-fade-up">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal/15 bg-white/75 px-3.5 py-2 text-[10px] font-extrabold uppercase tracking-[.15em] text-teal-deep"><Sparkles size={12} /> Your personal AI travel companion</div>
          <h1 className="text-[clamp(42px,6.2vw,72px)] font-extrabold leading-[1.02] tracking-[-.065em] text-navy">Your next journey starts with <span className="relative inline-block text-teal">intelligence<span className="absolute -bottom-2 left-0 h-[7px] w-[70%] rounded-full bg-orange/70" /></span><span className="text-orange">.</span></h1>
          <p className="mt-7 max-w-[510px] text-[15px] leading-7 text-muted md:text-[16px]">Discover destinations, build smarter itineraries, manage every expense and experience the world with your personal AI travel companion.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/plan-trip" className="group inline-flex items-center gap-2 rounded-full bg-teal px-6 py-3.5 text-sm font-extrabold text-white shadow-[0_9px_22px_rgba(21,156,145,.2)] transition hover:-translate-y-0.5 hover:bg-teal-deep">Plan my trip <ArrowUpRight size={16} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></Link>
            <Link href="/explore" className="inline-flex items-center gap-2 rounded-full border border-navy/10 bg-white/65 px-6 py-3.5 text-sm font-bold text-navy transition hover:border-teal/35 hover:bg-white">Explore destinations <ArrowRight size={15} /></Link>
            <Link href="/explore?demo=1" onClick={openDemo} className="rounded-full px-3 py-2 text-xs font-extrabold text-teal-deep underline decoration-teal/30 underline-offset-4 hover:decoration-teal">Try demo</Link>
          </div>
          <div className="mt-8 flex items-center gap-3 text-[11px] font-semibold text-muted"><span className="flex -space-x-2">{["#F4A261", "#159C91", "#587A9D"].map((color, i) => <span key={color} className="grid h-7 w-7 place-items-center rounded-full border-2 border-cream text-[9px] font-extrabold text-white" style={{ backgroundColor: color }}>{["Y", "M", "✦"][i]}</span>)}</span><span>One thoughtful plan, from first idea to the last stop.</span></div>
        </div>
        <div className="relative mx-auto w-full max-w-[610px] lg:ml-auto">
          <div className="absolute -right-8 -top-5 h-40 w-40 rounded-full bg-orange/10 blur-3xl" />
          <div className="relative overflow-hidden rounded-[32px] border-[7px] border-white bg-[#dae6df] shadow-[0_24px_70px_rgba(16,44,70,.16)]">
            <Image src={heroImage} alt="A sunlit travel collage of mountains, heritage architecture and tropical water" width={1200} height={900} priority unoptimized className="h-[380px] w-full object-cover sm:h-[450px] lg:h-[470px]" />
            <div className="absolute inset-0 bg-gradient-to-t from-navy/55 via-transparent to-navy/10" />
            <div className="absolute left-5 top-5 rounded-full border border-white/50 bg-white/85 px-3 py-2 text-[10px] font-extrabold uppercase tracking-[.13em] text-navy backdrop-blur"><span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-teal align-middle" /> Routes made personal</div>
            <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 text-white sm:bottom-7 sm:left-7 sm:right-7">
              <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-white/75">A little inspiration</p><p className="mt-1 text-2xl font-extrabold tracking-[-.04em] sm:text-3xl">Somewhere unforgettable</p><p className="mt-1 text-xs text-white/75">From the mountains to the sea</p></div>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-white/35 bg-white/15 backdrop-blur"><Compass size={21} /></span>
            </div>
          </div>
          <div className="glass-card soft-shadow absolute -bottom-8 left-4 flex max-w-[275px] items-center gap-3 rounded-2xl border border-white p-3.5 sm:-left-8 sm:bottom-9">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-pale text-teal-deep"><Route size={18} /></span>
            <div><p className="text-xs font-extrabold text-navy">A plan that moves with you</p><p className="mt-1 text-[10px] text-muted">Your route, budget & ideas together</p></div>
            <span className="ml-auto text-orange"><ArrowDownRight size={16} /></span>
          </div>
          <div className="absolute -right-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-orange text-white shadow-lg sm:grid"><Plane size={18} className="-rotate-12" /></div>
        </div>
      </div>
    </section>

    <section className="page-wrap relative z-10 -mt-1">
      <form onSubmit={startDemoTrip} className="rounded-[24px] border border-white bg-white p-4 shadow-[0_20px_60px_rgba(16,44,70,.10)] md:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-1"><div><p className="eyebrow">Start with the basics</p><h2 className="mt-1 text-lg font-extrabold tracking-tight text-navy">Your next trip, in a few details</h2></div><span className="inline-flex items-center gap-1.5 rounded-full bg-[#f7f7f3] px-3 py-1.5 text-[10px] font-bold text-muted"><span className="h-1.5 w-1.5 rounded-full bg-orange" /> Demo sample available</span></div>
        <div className="grid gap-2 md:grid-cols-[1fr_1fr_.8fr_.85fr_auto]">
          <label className="rounded-2xl bg-cream/75 px-4 py-3"><span className="flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-[.13em] text-muted"><MapPin size={11} /> From</span><input aria-label="Departure city" value={departure} onChange={(e) => setDeparture(e.target.value)} className="mt-1.5 w-full bg-transparent text-sm font-bold text-navy outline-none placeholder:text-muted" placeholder="Departure city" /></label>
          <label className="rounded-2xl bg-cream/75 px-4 py-3"><span className="flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-[.13em] text-muted"><Compass size={11} /> Going to</span><input aria-label="Destination" value={destination} onChange={(e) => setDestination(e.target.value)} className="mt-1.5 w-full bg-transparent text-sm font-bold text-navy outline-none placeholder:text-muted" placeholder="Destination" /></label>
          <label className="rounded-2xl bg-cream/75 px-4 py-3"><span className="flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-[.13em] text-muted"><Users size={11} /> Travellers</span><select aria-label="Number of travellers" value={travellers} onChange={(e) => setTravellers(e.target.value)} className="mt-1.5 w-full appearance-none bg-transparent text-sm font-bold text-navy outline-none">{[1,2,3,4,5,6].map((n) => <option key={n} value={n}>{n} traveller{n > 1 ? "s" : ""}</option>)}</select></label>
          <label className="rounded-2xl bg-cream/75 px-4 py-3"><span className="flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-[.13em] text-muted"><Wallet size={11} /> Budget</span><div className="mt-1.5 flex items-center gap-1 text-sm font-bold text-navy"><span>₹</span><input aria-label="Total budget in rupees" inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value.replace(/\D/g, ""))} className="min-w-0 w-full bg-transparent outline-none" /></div></label>
          <button className="inline-flex items-center justify-center gap-2 rounded-2xl bg-navy px-5 py-4 text-xs font-extrabold text-white transition hover:bg-navy-deep md:px-6" type="submit">Create my journey <ArrowRight size={14} /></button>
        </div>
        <p className="mt-3 px-1 text-[10px] text-muted">Create My Journey opens a labelled demo plan; sign in to save trips to an account.</p>
      </form>
    </section>

    <section id="about" className="page-wrap py-20 md:py-28">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="eyebrow">The whole journey, thoughtfully connected</p><h2 className="mt-3 max-w-[620px] text-3xl font-extrabold leading-tight tracking-[-.05em] text-navy md:text-[42px]">Less time piecing it together.<br className="hidden sm:block" /> More time looking forward.</h2></div><p className="max-w-[350px] text-sm leading-6 text-muted">A good trip has many moving parts. YatraMind helps you see how they fit, while keeping you in control of every choice.</p></div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{features.map((item, index) => <article key={item.title} className="group rounded-[22px] border border-line/80 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-teal/30 hover:shadow-card"><span className={`grid h-12 w-12 place-items-center rounded-2xl ${index === 1 || index === 4 ? "bg-orange-pale text-[#b66b2c]" : "bg-teal-pale text-teal-deep"}`}><item.icon size={21} strokeWidth={1.8} /></span><h3 className="mt-5 text-base font-extrabold text-navy">{item.title}</h3><p className="mt-2 text-[13px] leading-6 text-muted">{item.copy}</p><span className="mt-4 inline-flex items-center gap-1 text-[11px] font-extrabold text-teal opacity-0 transition group-hover:opacity-100">Explore <ChevronRight size={13} /></span></article>)}</div>
    </section>

    <section className="bg-[#f1eee6] py-16 md:py-20">
      <div className="page-wrap">
        <div className="flex items-end justify-between gap-4"><div><p className="eyebrow">A few places to begin</p><h2 className="mt-2 text-3xl font-extrabold tracking-[-.05em] text-navy md:text-[38px]">Somewhere worth remembering.</h2></div><Link href="/explore" className="hidden items-center gap-2 text-xs font-extrabold text-teal-deep sm:flex">Explore all <ArrowUpRight size={14} /></Link></div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{places.map((place, i) => <Link href={`/explore?destination=${encodeURIComponent(place.name)}`} key={place.name} className={`group relative overflow-hidden rounded-[20px] bg-[#c8d6d0] ${i === 0 ? "col-span-2 aspect-[1.6/1] sm:col-span-1 sm:aspect-[.76/1]" : "aspect-[.76/1]"}`}>
          <Image src={place.image} alt={`${place.name}, ${place.region}`} width={560} height={740} unoptimized className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
          <div className="absolute inset-0 bg-gradient-to-t from-navy/80 via-navy/10 to-transparent" />
          <span className="absolute left-3 top-3 rounded-full border border-white/30 bg-white/80 px-2.5 py-1 text-[8px] font-extrabold uppercase tracking-[.13em] text-navy backdrop-blur">{place.temp}</span>
          <div className="absolute bottom-0 left-0 right-0 p-4 text-white"><p className="text-[9px] font-bold uppercase tracking-[.14em] text-white/70">{place.region}</p><h3 className="mt-1 text-xl font-extrabold tracking-tight">{place.name}</h3><p className="mt-1 text-[10px] text-white/75">{place.detail}</p></div>
        </Link>)}</div>
        <Link href="/explore" className="mt-5 inline-flex items-center gap-2 text-xs font-extrabold text-teal-deep sm:hidden">Explore all destinations <ArrowRight size={14} /></Link>
      </div>
    </section>

    <section className="page-wrap py-20 md:py-24">
      <div className="grid overflow-hidden rounded-[30px] bg-navy text-white lg:grid-cols-[.92fr_1.08fr]">
        <div className="relative p-7 sm:p-10 lg:p-12"><div className="absolute -bottom-20 -left-12 h-56 w-56 rounded-full border border-white/10" /><span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[.06] px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[.16em] text-[#a8e5dc]"><Sparkles size={11} /> A little preview</span><h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-[-.05em] sm:text-4xl">A thoughtful plan.<br />A trip that feels like yours.</h2><p className="mt-4 max-w-md text-sm leading-6 text-white/60">Start with a place, a feeling, or a budget. Your plan can grow from there—and change whenever you do.</p><Link href="/assistant" className="mt-7 inline-flex items-center gap-2 rounded-full bg-[#9de0d4] px-5 py-3 text-xs font-extrabold text-navy transition hover:bg-white">Talk to YatraMind <ArrowRight size={14} /></Link></div>
        <div className="relative flex items-center bg-[#0e2b43] p-6 sm:p-9"><div className="absolute inset-y-0 left-0 hidden w-px bg-white/10 lg:block"/><div className="relative w-full rounded-[22px] border border-white/10 bg-white/[.06] p-5 sm:p-7"><div className="flex items-center gap-3 border-b border-white/10 pb-4"><span className="grid h-9 w-9 place-items-center rounded-xl bg-teal text-white"><Compass size={18} /></span><div><p className="text-sm font-extrabold">YatraMind</p><p className="text-[10px] text-white/50">A sample conversation</p></div><DataBadge status="DEMO" className="ml-auto" /></div><div className="ml-auto mt-5 max-w-[85%] rounded-2xl rounded-br-sm bg-white/10 px-4 py-3 text-xs leading-5 text-white/85">Plan a 4-day trip to Jaipur within ₹12,000.</div><div className="mt-4 flex max-w-[92%] gap-3 rounded-2xl rounded-bl-sm bg-white p-4 text-navy"><span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-teal-pale text-teal"><Sparkles size={14} /></span><p className="text-xs leading-5 text-navy/80">I can help you shape a budget-conscious Jaipur experience. Let’s explore stay, local transport, food, and cultural stops—then adjust the plan to your style.</p></div><div className="mt-5 flex flex-wrap gap-2"><span className="rounded-full border border-white/10 px-3 py-1.5 text-[9px] text-white/60">Culture</span><span className="rounded-full border border-white/10 px-3 py-1.5 text-[9px] text-white/60">Local food</span><span className="rounded-full border border-white/10 px-3 py-1.5 text-[9px] text-white/60">Under ₹12,000</span></div></div></div>
      </div>
    </section>

    <section className="page-wrap pb-20 md:pb-28"><div className="contour-card rounded-[30px] bg-[#e8f4ef] px-7 py-12 text-center sm:px-12 sm:py-16"><div className="relative z-10 mx-auto max-w-2xl"><p className="eyebrow">The world is waiting</p><h2 className="mt-3 text-3xl font-extrabold tracking-[-.055em] text-navy sm:text-5xl">Stop planning around your trip.<br className="hidden sm:block" /> Start experiencing it.</h2><p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-muted">Put the pieces together with a little more ease. Keep every decision yours.</p><Link href="/sign-in" className="mt-7 inline-flex items-center gap-2 rounded-full bg-teal px-6 py-3.5 text-sm font-extrabold text-white transition hover:bg-teal-deep">Start planning <ArrowUpRight size={15} /></Link></div></div></section>
  </>;
}
