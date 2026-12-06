"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type DemoActivity = { time: string; title: string; detail: string; cost: number; kind: string };
export type DemoTrip = {
  departure?: string;
  destination?: string;
  startDate?: string;
  endDate?: string;
  travellers?: number;
  budget?: number;
  interests?: string[];
  itinerary?: DemoActivity[][];
};

type DemoContextValue = {
  active: boolean;
  hydrated: boolean;
  trip: DemoTrip;
  enterDemo: () => void;
  exitDemo: () => void;
  saveDemoTrip: (update: Partial<DemoTrip>) => void;
};

const DemoContext = createContext<DemoContextValue | null>(null);
const DEMO_KEY = "yatramind.demo.v1";
const DEFAULT_TRIP: DemoTrip = {
  departure: "Mumbai",
  destination: "Jaipur",
  startDate: "2026-12-12",
  endDate: "2026-12-16",
  travellers: 2,
  budget: 24000,
  interests: ["Culture", "Food", "Photography"]
};

export function DemoProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [trip, setTrip] = useState<DemoTrip>(DEFAULT_TRIP);

  useEffect(() => {
    let storedActive = false;
    let storedTrip = DEFAULT_TRIP;
    try {
      const raw = window.localStorage.getItem(DEMO_KEY);
      if (raw) {
        const value = JSON.parse(raw) as { active?: boolean; trip?: DemoTrip } | null;
        storedActive = Boolean(value?.active);
        if (value?.trip) storedTrip = { ...DEFAULT_TRIP, ...value.trip };
      }
    } catch {
      try { window.localStorage.removeItem(DEMO_KEY); } catch { /* storage may be disabled */ }
    }

    const demoRequested = new URLSearchParams(window.location.search).get("demo") === "1";
    const nextActive = storedActive || demoRequested;
    setActive(nextActive);
    setTrip(storedTrip);
    if (demoRequested) {
      try { window.localStorage.setItem(DEMO_KEY, JSON.stringify({ active: true, trip: storedTrip })); } catch { /* storage may be disabled */ }
    }
    setHydrated(true);
  }, []);

  const persist = useCallback((nextActive: boolean, nextTrip: DemoTrip) => {
    try { window.localStorage.setItem(DEMO_KEY, JSON.stringify({ active: nextActive, trip: nextTrip })); } catch { /* private browsing may disable storage */ }
  }, []);

  const enterDemo = useCallback(() => {
    setActive(true);
    setTrip((current) => {
      const next = { ...DEFAULT_TRIP, ...current };
      persist(true, next);
      return next;
    });
  }, [persist]);

  const exitDemo = useCallback(() => {
    setActive(false);
    persist(false, trip);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (url.searchParams.get("demo") === "1") {
        url.searchParams.delete("demo");
        window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
      }
    }
  }, [persist, trip]);

  const saveDemoTrip = useCallback((update: Partial<DemoTrip>) => {
    setTrip((current) => {
      const next = { ...current, ...update };
      persist(true, next);
      return next;
    });
  }, [persist]);

  const value = useMemo(() => ({ active, hydrated, trip, enterDemo, exitDemo, saveDemoTrip }), [active, hydrated, trip, enterDemo, exitDemo, saveDemoTrip]);
  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const context = useContext(DemoContext);
  if (!context) throw new Error("useDemo must be used inside DemoProvider");
  return context;
}
