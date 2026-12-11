import { getDb } from "@/lib/db";
import {
  registryCommand,
  registryExecute,
  registryView,
} from "@/domains/competitions/registry";
import { principalIn, origin, bounded, noStore, failure } from "@/lib/http";
import { z } from "zod";
export const dynamic = "force-dynamic";
/** Sport Easy, step 6: the book of opponents and the competitions, for whoever edits the matches. */
export async function GET(request: Request) {
  try {
    return Response.json(
      await registryView(getDb(), await principalIn(request, "matches")),
      { headers: noStore },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    origin(request);
    const p = await principalIn(request, "matches"),
      body = JSON.parse(
        new TextDecoder().decode(await bounded(request, 20000)),
      );
    return Response.json(
      await registryExecute(
        getDb(),
        p,
        registryCommand.parse(body),
        z.uuid().parse(body.organizationId),
      ),
      { headers: noStore },
    );
  } catch (e) {
    return failure(e);
  }
}
