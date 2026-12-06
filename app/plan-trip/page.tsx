"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, ChevronRight, Compass, Heart, LoaderCircle, MapPin, Sparkles, Users, Wallet } from "lucide-react";
import { useDemo } from "@/components/demo-provider";
import { DataBadge } from "@/components/data-badge";

const steps = ["Destination", "Dates", "Travellers", "Budget", "Interests", "Travel style", "Review"];
const interestOptions = ["Nature", "Adventure", "Culture", "History", "Food", "Shopping", "Photography", "Relaxation", "Spiritual experiences", "Local experiences"];
const budgetShares: Record<string, number> = { round_trip_transport: .22, accommodation: .27, food: .16, local_transport: .08, activities: .10, shopping: .05, taxes_fees: .04, emergency_reserve: .08 };
type FormState = { departure: string; destination: string; startDate: string; endDate: string; travellers: number; children: number; rooms: number; travelType: string; budget: number; interests: string[]; travelStyle: string; crowd: string; food: string; requirements: string };
type AccountUser = { id: string; name: string | null; email: string | null };
type SavedTrip = { id: string; departure_city: string | null; destination: string; start_date: string | null; end_date: string | null; traveller_count: number; children_count: number; room_count: number; travel_type: string; total_group_budget: string; interests: string[]; preferences: Record<string, unknown> };
const defaults: FormState = { departure: "Mumbai", destination: "Jaipur", startDate: "2026-12-12", endDate: "2026-12-16", travellers: 2, children: 0, rooms: 1, travelType: "Friends", budget: 24000, interests: ["Culture", "Food"], travelStyle: "Balanced", crowd: "Balanced", food: "No preference", requirements: "" };
const formFromTrip = (trip: SavedTrip): FormState => ({
  ...defaults,
  departure: trip.departure_city ?? "",
  destination: trip.destination,
  startDate: trip.start_date ?? "",
  endDate: trip.end_date ?? "",
  travellers: trip.traveller_count,
  children: trip.children_count,
  rooms: trip.room_count,
  travelType: trip.travel_type,
  budget: Number(trip.total_group_budget),
  interests: trip.interests ?? [],
  travelStyle: typeof trip.preferences.travel_style === "string" ? trip.preferences.travel_style : defaults.travelStyle,
  crowd: typeof trip.preferences.crowd_preference === "string" ? trip.preferences.crowd_preference : defaults.crowd,
  food: typeof trip.preferences.food_preference === "string" ? trip.preferences.food_preference : defaults.food,
  requirements: typeof trip.preferences.requirements === "string" ? trip.preferences.requirements : ""
});

export default function PlanTripPage() {
  const router = useRouter();
  const { active, hydrated, trip, enterDemo, saveDemoTrip } = useDemo();
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [accountUser, setAccountUser] = useState<AccountUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedTripId, setSavedTripId] = useState("");
  const [form, setForm] = useState<FormState>(defaults);

  useEffect(() => {
    if (!hydrated) return;
    let alive = true;
    const params = new URLSearchParams(window.location.search);
    const selected = params.get("destination")?.trim();
    const tripId = active ? null : params.get("trip");
    if (active && !tripId) {
      setForm((current) => ({ ...current, ...defaults, ...trip, destination: selected || trip.destination || defaults.destination }));
      if (selected) saveDemoTrip({ destination: selected });
    } else if (!tripId) {
      setForm((current) => ({ ...current, ...defaults, destination: selected || current.destination || defaults.destination }));
      try {
        const pending = window.localStorage.getItem("yatramind.pending-trip.v1");
        if (pending) setForm((current) => ({ ...current, ...JSON.parse(pending) as Partial<FormState> }));
      } catch { window.localStorage.removeItem("yatramind.pending-trip.v1"); }
    }
    if (active) {
      setAccountUser(null);
      setAuthChecked(true);
    } else {
      fetch("/api/auth/me", { cache: "no-store" }).then(async (response) => {
        const data = await response.json() as { user: AccountUser | null };
        if (alive && response.ok) setAccountUser(data.user);
      }).catch(() => undefined).finally(() => { if (alive) setAuthChecked(true); });
    }
    if (tripId) {
      fetch(`/api/v1/trips/${encodeURIComponent(tripId)}`, { cache: "no-store" }).then(async (response) => {
        const data = await response.json() as { trip?: SavedTrip; detail?: string };
        if (!response.ok || !data.trip) throw new Error(data.detail ?? "This saved trip could not be opened.");
        if (alive) { setSavedTripId(data.trip.id); setForm(formFromTrip(data.trip)); }
      }).catch((exception) => { if (alive) setError(exception instanceof Error ? exception.message : "This saved trip could not be opened."); });
    }
    return () => { alive = false; };
  }, [hydrated, active]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((current) => ({ ...current, [key]: value }));
  const toggleInterest = (item: string) => update("interests", form.interests.includes(item) ? form.interests.filter((x) => x !== item) : [...form.interests, item]);

  function nextStep() {
    setError("");
    if (step === 1 && !form.destination.trim()) return setError("Add a destination or a place you’re considering.");
    if (step === 2 && form.startDate && form.endDate && form.endDate < form.startDate) return setError("Return date must be after your departure date.");
    if (step === 3 && form.travellers < 1) return setError("At least one traveller is required.");
    if (step < steps.length) setStep((value) => value + 1);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (form.travellers < 1) { setError("At least one traveller is required."); setStep(3); return; }
    if (form.endDate && form.startDate && form.endDate < form.startDate) { setError("Return date must be after your departure date."); setStep(2); return; }
    if (active) {
      saveDemoTrip({ departure: form.departure, destination: form.destination, startDate: form.startDate, endDate: form.endDate, travellers: form.travellers, budget: form.budget, interests: form.interests });
      setSaved(true);
      router.push("/budget?demo=1");
      return;
    }
    if (!accountUser) {
      try { window.localStorage.setItem("yatramind.pending-trip.v1", JSON.stringify(form)); } catch { /* private browsing may disable storage */ }
      setError("Sign in with Manus to save this plan securely to your account. Your form is kept only in this browser until then.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.destination,
        departure_city: form.departure || null,
        destination: form.destination,
        start_date: form.startDate || null,
        end_date: form.endDate || null,
        traveller_count: form.travellers,
        children_count: form.children,
        room_count: form.rooms,
        travel_type: form.travelType,
        total_group_budget: String(form.budget),
        currency: "INR",
        interests: form.interests,
        preferences: { travel_style: form.travelStyle, crowd_preference: form.crowd, food_preference: form.food, requirements: form.requirements },
        budget_categories: Object.fromEntries(Object.entries(budgetShares).map(([key, share]) => [key, String(Math.round(form.budget * share))]))
      };
      const response = await fetch(savedTripId ? `/api/v1/trips/${savedTripId}` : "/api/v1/trips", {
        method: savedTripId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json() as { trip?: { id: string }; detail?: string; error?: string };
      if (!response.ok || !data.trip?.id) throw new Error(data.detail ?? data.error ?? "The trip could not be saved.");
      setSavedTripId(data.trip.id);
      window.localStorage.setItem("yatramind.active-trip.v1", data.trip.id);
      window.localStorage.removeItem("yatramind.pending-trip.v1");
      setSaved(true);
      router.push("/my-trips");
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : "The trip could not be saved. Please try again.");
    } finally { setSaving(false); }
  }

  const perPerson = form.travellers > 0 ? Math.round(form.budget / form.travellers) : 0;
  const label = active ? "DEMO" : accountUser ? "ACCOUNT" : "ESTIMATED";

  return <section className="page-wrap py-10 md:py-14">
    <div className="mx-auto max-w-[940px]">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">The first step is yours</p><h1 className="mt-2 text-3xl font-extrabold tracking-[-.055em] text-navy md:text-[42px]">Let’s design your perfect journey.</h1><p className="mt-2 text-sm text-muted">Start with what you know. You can shape the rest as you go.</p></div>{active ? <DataBadge status="DEMO" /> : accountUser ? <span className="rounded-full border border-teal/20 bg-teal-pale/60 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-[.12em] text-teal-deep">Saved to your account</span> : <Link href="/sign-in" className="rounded-full border border-teal/25 bg-teal-pale/60 px-4 py-2.5 text-xs font-extrabold text-teal-deep">Sign in to save</Link>}</div>
      <div className="mt-8 flex overflow-x-auto pb-2"><div className="flex min-w-max items-center">{steps.map((stepLabel, i) => <div key={stepLabel} className="flex items-center"><button type="button" onClick={() => { if (i + 1 < step) { setStep(i + 1); setError(""); } }} className="flex items-center gap-2 rounded-full px-2 py-1.5 text-[10px] font-bold text-muted disabled:cursor-default sm:px-3"><span className={`grid h-7 w-7 place-items-center rounded-full text-[10px] ${step === i + 1 ? "bg-teal text-white" : step > i + 1 ? "bg-teal-pale text-teal-deep" : "bg-white text-muted"}`}>{step > i + 1 ? <Check size={13} /> : i + 1}</span><span className={step === i + 1 ? "text-navy" : ""}>{stepLabel}</span></button>{i < steps.length - 1 && <span className={`mx-1 h-px w-5 ${step > i + 1 ? "bg-teal/50" : "bg-line"}`} />}</div>)}</div></div>
      <form onSubmit={submit} className="mt-4 grid gap-5 lg:grid-cols-[1fr_280px]">
        <div className="min-h-[420px] rounded-[24px] border border-line bg-white p-5 shadow-card sm:p-8">
          <div className="mb-6 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-pale text-teal-deep">{step === 4 ? <Wallet size={18} /> : step === 5 ? <Heart size={18} /> : step === 3 ? <Users size={18} /> : <Compass size={18} />}</span><div><p className="text-[10px] font-extrabold uppercase tracking-[.15em] text-teal-deep">Step {step} of 7</p><h2 className="mt-0.5 text-lg font-extrabold text-navy">{["Where to?", "When would you like to go?", "Who’s coming along?", "What’s your budget?", "What do you love?", "How do you like to travel?", "Review your trip"][step - 1]}</h2></div></div>
          {step === 1 && <div className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-bold text-navy">Departure city<input value={form.departure} onChange={(e) => update("departure", e.target.value)} placeholder="e.g. Mumbai" className="mt-2 block w-full rounded-xl border border-line bg-cream/60 px-4 py-3 text-sm font-medium outline-none focus:border-teal" /></label><label className="text-xs font-bold text-navy">Preferred destination<input value={form.destination} onChange={(e) => update("destination", e.target.value)} placeholder="e.g. Jaipur" className="mt-2 block w-full rounded-xl border border-line bg-cream/60 px-4 py-3 text-sm font-medium outline-none focus:border-teal" /></label><p className="sm:col-span-2 flex items-start gap-2 rounded-xl bg-teal-pale/60 p-3 text-[11px] leading-5 text-teal-deep"><MapPin size={14} className="mt-0.5 shrink-0" />Destination suggestions are sample ideas; you can keep your destination flexible and adjust it later.</p></div>}
          {step === 2 && <div className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-bold text-navy">Departure date<input type="date" value={form.startDate} onChange={(e) => update("startDate", e.target.value)} className="mt-2 block w-full rounded-xl border border-line bg-cream/60 px-4 py-3 text-sm font-medium outline-none focus:border-teal" /></label><label className="text-xs font-bold text-navy">Return date<input type="date" value={form.endDate} min={form.startDate} onChange={(e) => update("endDate", e.target.value)} className="mt-2 block w-full rounded-xl border border-line bg-cream/60 px-4 py-3 text-sm font-medium outline-none focus:border-teal" /></label><p className="sm:col-span-2 rounded-xl bg-cream px-4 py-3 text-xs leading-5 text-muted">Flexible dates are welcome. These dates are planning details; live availability has not been checked.</p></div>}
          {step === 3 && <div className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-bold text-navy">Travellers<input type="number" min="1" max="100" value={form.travellers} onChange={(e) => update("travellers", Number(e.target.value))} className="mt-2 block w-full rounded-xl border border-line bg-cream/60 px-4 py-3 text-sm font-medium outline-none focus:border-teal" /></label><label className="text-xs font-bold text-navy">Children (optional)<input type="number" min="0" max="100" value={form.children} onChange={(e) => update("children", Number(e.target.value))} className="mt-2 block w-full rounded-xl border border-line bg-cream/60 px-4 py-3 text-sm font-medium outline-none focus:border-teal" /></label><label className="text-xs font-bold text-navy">Rooms<input type="number" min="1" max="50" value={form.rooms} onChange={(e) => update("rooms", Number(e.target.value))} className="mt-2 block w-full rounded-xl border border-line bg-cream/60 px-4 py-3 text-sm font-medium outline-none focus:border-teal" /></label><label className="text-xs font-bold text-navy">Travel type<select value={form.travelType} onChange={(e) => update("travelType", e.target.value)} className="mt-2 block w-full rounded-xl border border-line bg-cream/60 px-4 py-3 text-sm font-medium outline-none focus:border-teal">{["Solo", "Friends", "Family", "Group", "Couple"].map((x) => <option key={x}>{x}</option>)}</select></label></div>}
          {step === 4 && <div><label className="block text-xs font-bold text-navy">Total group budget (INR)<div className="mt-2 flex items-center rounded-xl border border-line bg-cream/60 px-4"><span className="text-base font-bold text-muted">₹</span><input inputMode="numeric" type="number" min="1" value={form.budget} onChange={(e) => update("budget", Number(e.target.value))} className="w-full bg-transparent px-2 py-3 text-lg font-extrabold text-navy outline-none" /></div></label><div className="mt-4 grid gap-3 rounded-2xl bg-teal-pale/60 p-4 sm:grid-cols-2"><div><p className="text-[10px] font-bold uppercase tracking-[.13em] text-teal-deep">Per person planning budget</p><p className="mt-1 text-2xl font-extrabold text-navy">₹{perPerson.toLocaleString("en-IN")}</p></div><p className="text-[11px] leading-5 text-muted">Include return transport, accommodation, food, local transport, activities, shopping, taxes/fees, plus a separate emergency reserve.</p></div></div>}
          {step === 5 && <div><p className="mb-4 text-xs leading-5 text-muted">Choose the details you’d like your trip to make room for.</p><div className="flex flex-wrap gap-2">{interestOptions.map((item) => <button key={item} type="button" onClick={() => toggleInterest(item)} className={`rounded-full border px-3.5 py-2.5 text-xs font-bold transition ${form.interests.includes(item) ? "border-teal bg-teal-pale text-teal-deep" : "border-line bg-white text-muted hover:border-teal/35"}`}>{form.interests.includes(item) && <Check size={12} className="mr-1 inline" />}{item}</button>)}</div></div>}
          {step === 6 && <div className="grid gap-5 sm:grid-cols-2"><label className="text-xs font-bold text-navy">Travel style<select value={form.travelStyle} onChange={(e) => update("travelStyle", e.target.value)} className="mt-2 block w-full rounded-xl border border-line bg-cream/60 px-4 py-3 text-sm outline-none">{["Budget", "Balanced", "Premium"].map((x) => <option key={x}>{x}</option>)}</select></label><label className="text-xs font-bold text-navy">Crowd preference<select value={form.crowd} onChange={(e) => update("crowd", e.target.value)} className="mt-2 block w-full rounded-xl border border-line bg-cream/60 px-4 py-3 text-sm outline-none">{["Quiet", "Balanced", "Lively"].map((x) => <option key={x}>{x}</option>)}</select></label><label className="text-xs font-bold text-navy sm:col-span-2">Food preference<select value={form.food} onChange={(e) => update("food", e.target.value)} className="mt-2 block w-full rounded-xl border border-line bg-cream/60 px-4 py-3 text-sm outline-none">{["Vegetarian", "Vegan", "Non-vegetarian", "No preference"].map((x) => <option key={x}>{x}</option>)}</select></label></div>}
          {step === 7 && <div><div className="grid gap-3 sm:grid-cols-2">{[["From", form.departure || "Flexible"], ["Destination", form.destination], ["Dates", `${form.startDate || "Flexible"} — ${form.endDate || "Flexible"}`], ["Travellers", `${form.travellers} · ${form.travelType}`], ["Group budget", `₹${form.budget.toLocaleString("en-IN")}`], ["Per person", `₹${perPerson.toLocaleString("en-IN")}`], ["Travel style", `${form.travelStyle} · ${form.crowd} crowds`], ["Food", form.food]].map(([label, value]) => <div key={label} className="rounded-xl bg-cream/70 p-3.5"><p className="text-[9px] font-extrabold uppercase tracking-[.13em] text-muted">{label}</p><p className="mt-1 text-sm font-bold text-navy">{value}</p></div>)}</div><div className="mt-3 rounded-xl bg-cream/70 p-3.5"><p className="text-[9px] font-extrabold uppercase tracking-[.13em] text-muted">Interests & notes</p><p className="mt-1 text-sm font-bold text-navy">{form.interests.join(", ") || "Add interests anytime"}</p><textarea value={form.requirements} onChange={(e) => update("requirements", e.target.value)} placeholder="Accessibility, transport or accommodation preferences (optional)" className="mt-3 min-h-[80px] w-full resize-y rounded-lg border border-line bg-white p-3 text-xs outline-none focus:border-teal" /></div><p className="mt-3 text-[10px] leading-5 text-muted">This saves an editable planning draft, not a booking or a live price check.</p></div>}
          {error && <div role="alert" className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-xs leading-5 text-red-700">{error}{!active && !accountUser && <span className="ml-1 font-extrabold"><Link href="/sign-in" className="underline">Sign in with Manus</Link></span>}</div>}
          {saved && <p role="status" className="mt-3 text-xs font-bold text-teal-deep">{active ? "Demo draft saved in this browser." : "Trip saved to your account."}</p>}
          <div className="mt-8 flex items-center justify-between border-t border-line pt-5"><button type="button" disabled={step === 1} onClick={() => { setStep((x) => x - 1); setError(""); }} className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold text-muted disabled:opacity-30"><ArrowLeft size={14} /> Back</button>{step < steps.length ? <button type="button" onClick={nextStep} className="inline-flex items-center gap-2 rounded-full bg-teal px-5 py-3 text-xs font-extrabold text-white hover:bg-teal-deep">Continue <ArrowRight size={14} /></button> : <button type="submit" disabled={saving || !authChecked && !active} onClick={() => { if (!active && !accountUser && authChecked) { try { window.localStorage.setItem("yatramind.pending-trip.v1", JSON.stringify(form)); } catch { /* storage may be unavailable */ } } }} className="inline-flex items-center gap-2 rounded-full bg-teal px-5 py-3 text-xs font-extrabold text-white hover:bg-teal-deep disabled:opacity-60">{saving ? <LoaderCircle size={14} className="animate-spin"/> : <Sparkles size={14} />}{active ? "Save demo plan" : savedTripId ? "Save trip changes" : "Save my trip"}</button>}</div>
        </div>
        <aside className="rounded-[22px] border border-line bg-[#f2f4ed] p-5"><p className="text-[10px] font-extrabold uppercase tracking-[.14em] text-teal-deep">A good plan stays flexible</p><p className="mt-2 text-sm font-bold leading-5 text-navy">You can change any detail later.</p><p className="mt-2 text-xs leading-5 text-muted">{active ? "Demo changes stay only in this browser." : accountUser ? "Your plan is saved to your Manus-linked YatraMind account." : "Sign in with Manus to save a trip to your account."}</p><div className="my-5 h-px bg-navy/10"/><div className="space-y-3 text-[11px] text-muted"><p className="flex items-center gap-2"><Check size={13} className="text-teal"/> Full-trip budget categories</p><p className="flex items-center gap-2"><Check size={13} className="text-teal"/> Your interests, pace and group details</p><p className="flex items-center gap-2"><Check size={13} className="text-teal"/> No booking without your approval</p></div>{!active && !accountUser && <Link href="/sign-in" className="mt-6 inline-flex items-center gap-1.5 text-[11px] font-extrabold text-teal-deep">Sign in to keep your trips <ChevronRight size={14}/></Link>}{accountUser && <p className="mt-6 text-[10px] font-bold text-muted">Account status: {label}</p>}</aside>
      </form>
    </div>
  </section>;
}
