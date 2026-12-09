import { getDb } from "@/lib/db";
import { clubSportCommand, clubSportExecute, clubSportView } from "@/domains/sports/club";
import { principal, origin, bounded, noStore, failure } from "@/lib/http";
import { z } from "zod";
export const dynamic = "force-dynamic";
/** Multi-sport, step 6: Settings › Club › « Votre sport ». */
export async function GET(request: Request) {
  try {
    return Response.json(await clubSportView(getDb(), await principal(request)), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    origin(request);
    const p = await principal(request),
      body = JSON.parse(new TextDecoder().decode(await bounded(request, 8000)));
    return Response.json(await clubSportExecute(getDb(), p, clubSportCommand.parse(body), z.uuid().parse(body.organizationId)), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
