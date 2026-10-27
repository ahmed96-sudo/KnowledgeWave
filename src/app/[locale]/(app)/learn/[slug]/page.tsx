import { setRequestLocale } from "next-intl/server";
import { PlayerPage } from "@/components/player/player-page";

export default async function LearnIndex({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  return <PlayerPage slug={slug} />;
}
