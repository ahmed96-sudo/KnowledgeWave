import { setRequestLocale } from "next-intl/server";
import { CertificateView } from "@/components/student/certificates";

export default async function CertificatePage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <CertificateView id={id} />;
}
