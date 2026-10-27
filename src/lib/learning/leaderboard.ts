import type { Localized } from "@/lib/schemas";

/** Mock peers with weekly XP; the learner is merged in at runtime. */
export const peers: { id: string; name: Localized; xp: number }[] = [
  { id: "p1", name: { en: "Layla M.", ar: "ليلى م." }, xp: 940 },
  { id: "p2", name: { en: "Daniel K.", ar: "دانيال ك." }, xp: 810 },
  { id: "p3", name: { en: "Noor A.", ar: "نور أ." }, xp: 690 },
  { id: "p4", name: { en: "Karim S.", ar: "كريم س." }, xp: 540 },
  { id: "p5", name: { en: "Sofia R.", ar: "صوفيا ر." }, xp: 420 },
  { id: "p6", name: { en: "Omar T.", ar: "عمر ت." }, xp: 310 },
  { id: "p7", name: { en: "Maya D.", ar: "مايا د." }, xp: 190 },
];

export type Entry = { id: string; name: Localized; xp: number; me: boolean };

export function buildLeaderboard(me: { name: string; xp: number }): (Entry & { rank: number })[] {
  const all: Entry[] = [...peers.map((p) => ({ ...p, me: false })), { id: "me", name: { en: me.name, ar: me.name }, xp: me.xp, me: true }];
  return all.sort((a, b) => b.xp - a.xp).map((e, i) => ({ ...e, rank: i + 1 }));
}
