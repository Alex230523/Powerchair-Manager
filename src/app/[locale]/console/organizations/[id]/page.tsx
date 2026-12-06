import { notFound } from "next/navigation";
import { isLocale } from "@/lib/locale";
import { HubOrganizationPage } from "@/components/console/pages";
export const metadata = {
  title: "Console · Powerchair Football Manager",
};
export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  return <HubOrganizationPage locale={locale} id={id} />;
}
