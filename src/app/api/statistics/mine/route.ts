import { getDb } from "@/lib/db";
import { myStatistics } from "@/domains/statistics/mine";
import { principalIn, noStore, failure } from "@/lib/http";
export const dynamic = "force-dynamic";

/** Sport Easy, step 3: « Mes statistiques », a player's own figures (or a parent's children's), by season (?season=). */
export async function GET(request: Request) {
  try {
    const season = new URL(request.url).searchParams.get("season") ?? undefined;
    return Response.json(await myStatistics(getDb(), await principalIn(request, "statistics"), season), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
