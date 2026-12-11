import { getDb } from "@/lib/db";
import { z } from "zod";
import { archiveCommand, archiveExecute, archiveView } from "@/domains/console/archive";
import { principal, origin, bounded, noStore, failure } from "@/lib/http";
export const dynamic = "force-dynamic";

/** Hub, step 10 (11/12/2026): the archive of a club, from its page in the hub. */
export async function GET(request: Request) {
  try {
    const p = await principal(request),
      id = z.uuid().parse(new URL(request.url).searchParams.get("organizationId"));
    return Response.json(await archiveView(getDb(), p, id), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    origin(request);
    const p = await principal(request),
      body = JSON.parse(new TextDecoder().decode(await bounded(request, 4000)));
    return Response.json(await archiveExecute(getDb(), p, archiveCommand.parse(body)), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
