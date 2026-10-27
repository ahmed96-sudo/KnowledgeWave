import { CheckCircle2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Logo } from "@/components/layout/logo";

/** Split layout: form on one side, brand panel on the other (hidden on small screens). */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  const t = useTranslations("auth.panel");
  return (
    <div className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-2">
      <div className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md space-y-8">
          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
            <p className="text-muted-foreground">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-center">
        <div aria-hidden className="absolute -end-24 -top-24 size-96 rounded-full bg-white/10 blur-2xl" />
        <div aria-hidden className="absolute -bottom-32 -start-20 size-96 rounded-full bg-white/10 blur-2xl" />
        <div className="relative max-w-md space-y-8">
          <div className="inline-flex rounded-2xl bg-white p-3 text-primary [--primary:#164e88]"><Logo /></div>
          <h2 className="text-3xl font-extrabold leading-tight text-balance">{t("title")}</h2>
          <ul className="space-y-4">
            {(["one", "two", "three"] as const).map((k) => (
              <li key={k} className="flex gap-3"><CheckCircle2 className="mt-0.5 size-5 shrink-0 opacity-90" /><span className="opacity-95">{t(k)}</span></li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
