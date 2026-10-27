import { cn } from "@/lib/utils";

export function InstructorAvatar({ name, className }: { name: string; className?: string }) {
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-primary/60 font-bold text-primary-foreground", className)} aria-hidden>
      {name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
    </span>
  );
}
