import { cn } from "@/lib/utils";

export function PageHeader({ title, description, children, className }: { title: string; description?: string; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("border-b bg-gradient-to-b from-brand-soft/60 to-transparent", className)}>
      <div className="container-page space-y-3 py-12 sm:py-16">
        <h1 className="text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">{title}</h1>
        {description && <p className="max-w-2xl text-pretty text-muted-foreground sm:text-lg">{description}</p>}
        {children}
      </div>
    </div>
  );
}
