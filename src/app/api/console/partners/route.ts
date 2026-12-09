import { getDb } from "@/lib/db";
import { partnerCommand, partnerExecute, partnersView } from "@/domains/console/contacts";
import { principal, origin, bounded, noStore, failure } from "@/lib/http";
export const dynamic = "force-dynamic";

/** Hub, step 3: the platform's providers, what they cost, until when, and whether they touch the data (owner and finance write). */
export async function GET(request: Request) {
  try {
    return Response.json(await partnersView(getDb(), await principal(request)), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    origin(request);
    const p = await principal(request),
      body = JSON.parse(new TextDecoder().decode(await bounded(request, 8000)));
    return Response.json(await partnerExecute(getDb(), p, partnerCommand.parse(body)), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
