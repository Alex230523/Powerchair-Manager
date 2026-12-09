import { notFound } from "next/navigation";
import { isLocale } from "@/lib/locale";
import { FinanceExpenses } from "@/components/finance-expenses";
export const metadata = { title: "Notes de frais · Finances · Powerchair Football Manager" };
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <FinanceExpenses locale={locale} />;
}
