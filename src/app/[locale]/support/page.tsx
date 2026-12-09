import { notFound } from "next/navigation";
import { isLocale } from "@/lib/locale";
import { SupportDesk } from "@/components/support";
import { ticketCategories } from "@/domains/support/schema";
export const metadata = {
  title: "Support · Powerchair Football Manager",
};
export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ category?: string; subject?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  // Multi-sport, step 6: « Demander une adaptation » opens the form already filled in.
  const q = await searchParams;
  const category = ticketCategories.find((c) => c === q.category);
  return <SupportDesk locale={locale} prefill={category ? { category, subject: (q.subject ?? "").slice(0, 160) } : undefined} />;
}
