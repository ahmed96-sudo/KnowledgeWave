import { Award, Flame, GraduationCap, Library, Play, Star, Target, Trophy, Zap, type LucideIcon } from "lucide-react";

const icons: Record<string, LucideIcon> = { play: Play, graduation: GraduationCap, flame: Flame, target: Target, star: Star, library: Library, zap: Zap, trophy: Trophy };

export function BadgeIcon({ name, className }: { name: string; className?: string }) {
  const Icon = icons[name] ?? Award;
  return <Icon className={className} aria-hidden />;
}
