import { getDb } from "@/lib/db";
import {
  communicationCommand,
  communicationExecute,
  communicationView,
} from "@/domains/console/communication";
import { principal, origin, bounded, noStore, failure } from "@/lib/http";
export const dynamic = "force-dynamic";

/** Hub, step 9 (11/12/2026): « Annonces », « Bandeau » and « Nouveautés ». */
export async function GET(request: Request) {
  try {
    return Response.json(
      await communicationView(getDb(), await principal(request)),
      { headers: noStore },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    origin(request);
    const p = await principal(request),
      body = JSON.parse(
        new TextDecoder().decode(await bounded(request, 20000)),
      );
    return Response.json(
      await communicationExecute(getDb(), p, communicationCommand.parse(body)),
      { headers: noStore },
    );
  } catch (e) {
    return failure(e);
  }
}
