import { notFound } from "next/navigation";
import { isLocale } from "@/lib/locale";
import { MyStatistics } from "@/components/my-statistics";
export const metadata = { title: "Mes statistiques · Parasport Manager" };
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <MyStatistics locale={locale} />;
}
