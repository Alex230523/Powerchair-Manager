import { notFound } from "next/navigation";
import { isLocale } from "@/lib/locale";
import { HubAccountPage } from "@/components/console/pages";
export const metadata = {
  title: "Console · Powerchair Football Manager",
};
export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale) || id.length > 100) notFound();
  return <HubAccountPage locale={locale} id={id} />;
}
