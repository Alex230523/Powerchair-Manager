import { notFound } from "next/navigation";
import { isLocale } from "@/lib/locale";
import { MyExpenses } from "@/components/my-expenses";
export const metadata = { title: "Mes notes de frais · Parasport Manager" };
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <MyExpenses locale={locale} />;
}
