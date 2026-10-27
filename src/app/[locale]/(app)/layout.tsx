import { setRequestLocale } from "next-intl/server";

/** Immersive shell (course player, quiz): no site header or footer. */
export default async function AppLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <main id="main" className="min-h-dvh">{children}</main>;
}
