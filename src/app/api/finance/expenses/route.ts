import { z } from "zod";
import { getDb } from "@/lib/db";
import { claimsView, managerExecute } from "@/domains/expenses/service";
import { managerCommand } from "@/domains/expenses/schema";
import { bounded, failure, noStore, origin, principalIn } from "@/lib/http";
export const dynamic = "force-dynamic";

/** Finances ASBL, étape 2 : les notes de frais du club, côté trésorerie. */
export async function GET(request: Request) {
  try {
    return Response.json(await claimsView(getDb(), await principalIn(request, "finance")), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    origin(request);
    const p = await principalIn(request, "finance"),
      body = JSON.parse(new TextDecoder().decode(await bounded(request, 60000)));
    return Response.json(await managerExecute(getDb(), p, managerCommand.parse(body), z.uuid().parse(body.organizationId)), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
