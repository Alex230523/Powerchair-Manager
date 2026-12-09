import { z } from "zod";
import { getDb } from "@/lib/db";
import { AccessError } from "@/domains/access/service";
import { claimantExecute, myClaims, submitClaim } from "@/domains/expenses/service";
import { claimantCommand, claimInput } from "@/domains/expenses/schema";
import { receiptMaxBytes } from "@/domains/finance/schema";
import { bounded, failure, noStore, origin, principalIn } from "@/lib/http";
export const dynamic = "force-dynamic";

/** Finances ASBL, étapes 2 et 3 : ses propres notes de frais (toute personne active dans le club). */
export async function GET(request: Request) {
  try {
    return Response.json(await myClaims(getDb(), await principalIn(request, "finance")), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}

/** Une note, avec sa pièce s'il y en a une (multipart, champ « file »), ou une commande JSON (retirer). */
export async function POST(request: Request) {
  try {
    origin(request);
    const p = await principalIn(request, "finance");
    const type = request.headers.get("content-type") ?? "";
    const bytes = await bounded(request, receiptMaxBytes + 200000);
    if (!type.startsWith("multipart/form-data")) {
      const body = JSON.parse(new TextDecoder().decode(bytes));
      return Response.json(await claimantExecute(getDb(), p, claimantCommand.parse(body), z.uuid().parse(body.organizationId)), { headers: noStore });
    }
    let d: FormData;
    try {
      d = await new Request(request.url, { method: "POST", headers: { "content-type": type }, body: bytes }).formData();
    } catch {
      throw new AccessError("RECEIPT_REQUIRED", 400);
    }
    // Une pièce est obligatoire pour des frais réels, facultative pour un forfait ou des kilomètres (le service décide).
    const f = d.get("file");
    const file = f instanceof File && f.size > 0 ? { name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) } : null;
    const parsed = claimInput.safeParse(Object.fromEntries([...d.entries()].filter(([, v]) => typeof v === "string")));
    if (!parsed.success) throw new AccessError(parsed.error.issues.some((i) => i.message === "IBAN_INVALID") ? "IBAN_INVALID" : "INVALID_INPUT", 400);
    return Response.json(await submitClaim(getDb(), p, parsed.data, file, z.uuid().parse(d.get("organizationId"))), { headers: noStore });
  } catch (e) {
    return failure(e);
  }
}
