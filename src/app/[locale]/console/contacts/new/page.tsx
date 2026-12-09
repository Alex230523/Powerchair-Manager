import { notFound } from "next/navigation";
import { isLocale } from "@/lib/locale";
import { HubNewContactPage } from "@/components/console/pages";
export const metadata = {
  title: "Console · Powerchair Football Manager",
};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ category?: string; parent?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { category, parent } = await searchParams;
  return <HubNewContactPage locale={locale} category={category === "other" ? "other" : "prospect"} parent={parent && uuid.test(parent) ? parent : null} />;
}
