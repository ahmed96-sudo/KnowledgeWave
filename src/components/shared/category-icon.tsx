import { Briefcase, Camera, Code, Cpu, Database, Lightbulb, Megaphone, Palette, Compass, type LucideIcon } from "lucide-react";

const icons: Record<string, LucideIcon> = {
  code: Code, palette: Palette, cpu: Cpu, database: Database,
  briefcase: Briefcase, megaphone: Megaphone, lightbulb: Lightbulb, camera: Camera,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = icons[name] ?? Compass;
  return <Icon className={className} aria-hidden />;
}
