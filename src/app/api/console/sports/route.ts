import { getDb } from "@/lib/db";
import { consoleOrganizationSport, consoleSportExecute, consoleSports, sportChangeCommand } from "@/domains/console/sports";
import { principal, origin, bounded, noStore, failure } from "@/lib/http";
import { isLocale } from "@/lib/locale";
export const dynamic = "force-dynamic";
/** Multi-sport, step 7: the sports of the platform, and an organisation's sport, in the hub. */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url),
      p = await principal(request),
      organization = url.searchParams.get("organization");
    if (organization) return Response.json(await consoleOrganizationSport(getDb(), p, organization), { headers: noStore });
    const locale = url.searchParams.get("locale") ?? "fr";
    return Response.json(await consoleSports(getDb(), p, isLocale(locale) ? locale : "fr"), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    origin(request);
    const p = await principal(request),
      body = JSON.parse(new TextDecoder().decode(await bounded(request, 8000)));
    return Response.json(await consoleSportExecute(getDb(), p, sportChangeCommand.parse(body)), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
