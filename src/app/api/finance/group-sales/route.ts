import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  groupSalesExecute,
  groupSalesView,
  teamSalesView,
} from "@/domains/group-sales/service";
import { groupSaleCommand } from "@/domains/group-sales/schema";
import { bounded, failure, noStore, origin, principalIn } from "@/lib/http";
export const dynamic = "force-dynamic";

/**
 * Finances ASBL, étape 7 : les ventes groupées du club (lecture : les lecteurs
 * de l'argent). Avec ?team=, la part d'une équipe, lue aussi par ses entraîneurs.
 */
export async function GET(request: Request) {
  try {
    const team = new URL(request.url).searchParams.get("team");
    if (team !== null) return Response.json(await teamSalesView(getDb(), await principalIn(request, "finance"), z.uuid().parse(team)), { headers: noStore });
    return Response.json(
      await groupSalesView(getDb(), await principalIn(request, "finance")),
      { headers: noStore },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(request: Request) {
  try {
    origin(request);
    const p = await principalIn(request, "finance"),
      body = JSON.parse(
        new TextDecoder().decode(await bounded(request, 20000)),
      );
    return Response.json(
      await groupSalesExecute(
        getDb(),
        p,
        groupSaleCommand.parse(body),
        z.uuid().parse(body.organizationId),
      ),
      { headers: noStore },
    );
  } catch (e) {
    return failure(e);
  }
}
