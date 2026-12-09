import { getDb } from "@/lib/db";
import { homeCommand, homeExecute } from "@/domains/console/home";
import { principal, origin, bounded, noStore, failure } from "@/lib/http";
export const dynamic = "force-dynamic";

/** Hub, step 6 (09/12/2026): plan a line of « À faire » (take it, put it off) and set the alert thresholds. The figures come with GET /api/console. */
export async function POST(request: Request) {
  try {
    origin(request);
    const p = await principal(request),
      body = JSON.parse(new TextDecoder().decode(await bounded(request, 2000)));
    return Response.json(
      await homeExecute(getDb(), p, homeCommand.parse(body)),
      { headers: noStore },
    );
  } catch (e) {
    return failure(e);
  }
}
