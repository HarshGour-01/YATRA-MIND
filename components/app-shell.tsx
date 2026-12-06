"use client";

import type { ReactNode } from "react";
import { Navigation } from "@/components/navigation";
import { SiteFooter } from "@/components/site-footer";
import { useDemo } from "@/components/demo-provider";

export function AppShell({ children }: { children: ReactNode }) {
  const { active } = useDemo();
  return (
    <>
      <Navigation />
      {active && <div className="border-b border-teal/10 bg-teal-pale/75 px-4 py-2 text-center text-[11px] font-bold tracking-wide text-teal-deep"><span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-orange align-middle" />DEMO MODE · Sample trip data only · Changes are saved in this browser</div>}
      <main>{children}</main>
      <SiteFooter />
    </>
  );
}
