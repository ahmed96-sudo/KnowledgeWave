import { cn } from "@/lib/utils";

export function SectionHeading({ title, description, align = "center", className }: { title: string; description?: string; align?: "center" | "start"; className?: string }) {
  return (
    <div className={cn("max-w-2xl space-y-3", align === "center" ? "mx-auto text-center" : "text-start", className)}>
      <h2 className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{title}</h2>
      {description && <p className="text-pretty text-muted-foreground sm:text-lg">{description}</p>}
    </div>
  );
}
