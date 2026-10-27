import { SearchX } from "lucide-react";

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed bg-card/50 px-6 py-16 text-center">
      <div className="grid size-14 place-items-center rounded-full bg-brand-soft text-primary"><SearchX className="size-6" /></div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action}
    </div>
  );
}
