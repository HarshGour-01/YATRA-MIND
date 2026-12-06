import { CircleDot } from "lucide-react";

const styles: Record<string, string> = {
  DEMO: "bg-orange-pale text-[#9a5c20]",
  ESTIMATED: "bg-[#fff0cf] text-[#946814]",
  LIVE: "bg-[#d9f4e7] text-[#18714d]",
  CACHED: "bg-[#e7edf5] text-[#49617b]",
  UNAVAILABLE: "bg-[#f2e9e5] text-[#865f51]"
};

export function DataBadge({ status = "DEMO", className = "" }: { status?: string; className?: string }) {
  const label = status.toUpperCase();
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-extrabold tracking-[.12em] ${styles[label] ?? styles.DEMO} ${className}`}><CircleDot size={10} strokeWidth={2.5} />{label}</span>;
}
