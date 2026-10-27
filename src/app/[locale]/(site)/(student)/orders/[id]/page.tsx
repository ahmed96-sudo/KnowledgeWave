import { setRequestLocale } from "next-intl/server";
import { OrderReceipt } from "@/components/student/orders";

export default async function OrderPage({ params, searchParams }: { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ new?: string }> }) {
  const { locale, id } = await params;
  const { new: isNew } = await searchParams;
  setRequestLocale(locale);
  return <OrderReceipt id={id} justPlaced={isNew === "1"} />;
}
