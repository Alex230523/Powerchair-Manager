import { getDb } from "@/lib/db";
import {
  solidarityCommand,
  solidarityExecute,
  solidarityView,
} from "@/domains/dues/solidarity";
import { principalIn, origin, bounded, noStore, failure } from "@/lib/http";
import { z } from "zod";
export const dynamic = "force-dynamic";
/** L'aide solidaire sur une cotisation (finances aux normes ASBL, étape 6). */
export async function GET(request: Request) {
  try {
    return Response.json(
      await solidarityView(getDb(), await principalIn(request, "dues")),
      { headers: noStore },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    origin(request);
    const p = await principalIn(request, "dues"),
      body = JSON.parse(new TextDecoder().decode(await bounded(request, 6000)));
    return Response.json(
      await solidarityExecute(
        getDb(),
        p,
        solidarityCommand.parse(body),
        z.uuid().parse(body.organizationId),
      ),
      { headers: noStore },
    );
  } catch (e) {
    return failure(e);
  }
}
