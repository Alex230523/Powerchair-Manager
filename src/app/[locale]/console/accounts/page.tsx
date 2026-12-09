import { notFound } from "next/navigation";
import { isLocale } from "@/lib/locale";
import { HubAccountsPage } from "@/components/console/pages";
export const metadata = {
  title: "Console · Powerchair Football Manager",
};
export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <HubAccountsPage locale={locale} q={((await searchParams).q ?? "").slice(0, 200)} />;
}
