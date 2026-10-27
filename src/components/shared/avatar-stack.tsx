import { cn } from "@/lib/utils";

const tones = ["bg-primary text-primary-foreground", "bg-secondary text-secondary-foreground", "bg-accent text-accent-foreground", "bg-muted text-foreground"];

/** Overlapping initials avatars (no photos of real people). */
export function AvatarStack({ names, size = "md", extra }: { names: string[]; size?: "sm" | "md"; extra?: string }) {
  const dim = size === "sm" ? "size-7 text-[10px]" : "size-9 text-xs";
  return (
    <div className="flex -space-x-2 rtl:space-x-reverse" aria-hidden>
      {names.map((n, i) => (
        <span key={n} className={cn("grid place-items-center rounded-full border-2 border-card font-semibold", dim, tones[i % tones.length])}>
          {n.split(" ").map((p) => p[0]).join("")}
        </span>
      ))}
      {extra && <span className={cn("grid place-items-center rounded-full border-2 border-card bg-primary font-bold text-primary-foreground", dim)}>{extra}</span>}
    </div>
  );
}
