import { notFound } from "next/navigation";
import { isLocale } from "@/lib/locale";
import { GroupSales } from "@/components/group-sales";
export const metadata = {
  title: "Ventes groupées · Finances · Powerchair Football Manager",
};
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <GroupSales locale={locale} />;
}
