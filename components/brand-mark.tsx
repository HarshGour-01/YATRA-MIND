import Image from "next/image";

export function BrandMark({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${light ? "text-white" : "text-navy"}`}>
      <span className={`relative shrink-0 overflow-hidden rounded-full border border-teal/20 bg-white shadow-sm ${compact ? "h-10 w-10" : "h-12 w-12"}`}>
        <Image
          src="/images/yatramind-logo-round.png"
          alt="YatraMind travel compass logo"
          fill
          sizes={compact ? "40px" : "48px"}
          unoptimized
          className="object-cover"
        />
      </span>
      <span className="leading-none">
        <span className={`${compact ? "text-[17px]" : "text-[19px]"} font-extrabold tracking-[-.055em]`}>Yatra<span className={light ? "text-[#9de0d4]" : "text-teal"}>Mind</span></span>
        {!compact && <span className={`mt-1 block text-[9px] font-bold uppercase tracking-[.18em] ${light ? "text-white/55" : "text-muted"}`}>Think less. Explore more.</span>}
      </span>
    </span>
  );
}
