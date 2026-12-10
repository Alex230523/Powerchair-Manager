import { notFound } from "next/navigation";
import { isLocale } from "@/lib/locale";
import { HubSecurityPage } from "@/components/console/pages";
export const metadata = {
  title: "Console · Parasport Manager",
};
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <HubSecurityPage locale={locale} />;
}
