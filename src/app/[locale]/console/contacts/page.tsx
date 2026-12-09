import { notFound } from "next/navigation";
import { isLocale } from "@/lib/locale";
import { HubContactsPage } from "@/components/console/pages";
export const metadata = {
  title: "Console · Powerchair Football Manager",
};
export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const tab = (await searchParams).tab;
  return <HubContactsPage locale={locale} tab={tab === "clients" || tab === "others" ? tab : "prospects"} />;
}
