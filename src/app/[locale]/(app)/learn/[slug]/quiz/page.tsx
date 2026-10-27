import { setRequestLocale } from "next-intl/server";
import { QuizPage } from "@/components/player/quiz-page";

export default async function Page({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  return <QuizPage slug={slug} />;
}
