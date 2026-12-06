import { notFound } from "next/navigation";
import { isLocale } from "@/lib/locale";
import { HubSectionPage } from "@/components/console/pages";
export const metadata = {
  title: "Console · Powerchair Football Manager",
};
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <HubSectionPage locale={locale} section="organizations" />;
}
