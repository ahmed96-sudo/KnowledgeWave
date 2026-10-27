import { cn } from "@/lib/utils";

export function StatCard({ icon, label, value, sub, className, children }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub?: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn("rounded-3xl border bg-card p-5 shadow-card", className)}>
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-primary">{icon}</span>
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
      </div>
      <p className="mt-3 text-3xl font-extrabold tracking-tight">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
      {children}
    </div>
  );
}
