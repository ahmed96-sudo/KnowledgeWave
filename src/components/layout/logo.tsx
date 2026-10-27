import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** SVG recreation of the original mark (monitor + graduation cap) so it follows the theme colour. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 44" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <rect x="2" y="2" width="44" height="31" rx="2.5" />
      <path d="M2 26h44" />
      <path d="M17 33l-3 8h20l-3-8" />
      <path d="M24 9l-12 5 12 5 12-5-12-5Z" fill="currentColor" stroke="none" opacity="0.18" />
      <path d="M24 9l-12 5 12 5 12-5-12-5Z" />
      <path d="M17 17v4.5c0 1.5 3.2 3 7 3s7-1.5 7-3V17" />
      <path d="M36 14v6" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" aria-label="KnowledgeWave" className={cn("flex items-center gap-2.5 text-primary", className)}>
      <LogoMark className="h-8 w-auto" />
      <span dir="ltr" className="font-latin text-[0.95rem] font-extrabold leading-[1.05] tracking-wide uppercase" style={{ fontFamily: "var(--font-latin), sans-serif" }}>
        Knowledge
        <br />
        Wave
      </span>
    </Link>
  );
}
