import { notFound } from "next/navigation";
import { isLocale } from "@/lib/locale";
import { HubSectionPage } from "@/components/console/pages";
export const metadata = {
  title: "Console · Powerchair Football Manager",
};
export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ ticket?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const ticket = (await searchParams).ticket;
  return <HubSectionPage locale={locale} section="support" ticket={ticket && /^[0-9a-f-]{36}$/i.test(ticket) ? ticket : null} />;
}
