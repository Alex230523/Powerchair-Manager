import { notFound } from "next/navigation";
import { isLocale } from "@/lib/locale";
import { HubCreatePage } from "@/components/console/pages";
export const metadata = {
  title: "Console · Powerchair Football Manager",
};
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ from?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { from } = await searchParams;
  // Hub, step 3: « Devenu client » opens this form filled from the prospect's card.
  return <HubCreatePage locale={locale} from={from && uuid.test(from) ? from : null} />;
}
