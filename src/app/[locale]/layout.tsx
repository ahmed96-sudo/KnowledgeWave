import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, IBM_Plex_Sans_Arabic } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing, isRtl } from "@/i18n/routing";
import { Providers } from "@/components/providers/providers";
import { ThemeScript } from "@/components/providers/theme-script";
import { CommandPalette } from "@/components/layout/command-palette";
import { ActingBanner } from "@/components/admin/acting-banner";
import "../globals.css";

const latin = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-latin", display: "swap" });
const arabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--font-arabic", display: "swap" });

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f9f9fb" },
    { media: "(prefers-color-scheme: dark)", color: "#08111d" },
  ],
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: { default: t("title"), template: `%s | KnowledgeWave` },
    description: t("description"),
  };
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const dir = isRtl(locale) ? "rtl" : "ltr";

  return (
    <html lang={locale} dir={dir} data-scroll-behavior="smooth" suppressHydrationWarning className={`${latin.variable} ${arabic.variable}`}>
      {/* suppressHydrationWarning: browser extensions (Grammarly, ColorZilla...) inject attributes into <body>. */}
      <body suppressHydrationWarning className="flex min-h-dvh flex-col">
        <ThemeScript />
        <NextIntlClientProvider>
          <Providers dir={dir}>
            {children}
            <CommandPalette />
            <ActingBanner />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
