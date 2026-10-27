"use client";

import { useTranslations } from "next-intl";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export function FaqList() {
  const t = useTranslations("faq");
  const items = t.raw("items") as { q: string; a: string }[];
  return (
    <Accordion className="mx-auto max-w-3xl overflow-hidden rounded-3xl border bg-card px-6 shadow-card">
      {items.map((it, i) => (
        <AccordionItem key={i} value={String(i)}>
          <AccordionTrigger className="py-5 text-base font-semibold">{it.q}</AccordionTrigger>
          <AccordionContent className="pb-5 text-muted-foreground">{it.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
