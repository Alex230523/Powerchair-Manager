import { z } from "zod";
import { getDb } from "@/lib/db";
import { claimFile } from "@/domains/expenses/service";
import { disposition, failure, noStore, principalIn, servedType } from "@/lib/http";
export const dynamic = "force-dynamic";

/** La pièce d'une note de frais : à son auteur et à qui lit les finances. Affichée sans rien exécuter. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const f = await claimFile(getDb(), await principalIn(request, "finance"), z.uuid().parse((await params).id));
    return new Response(new Uint8Array(f.content), {
      headers: {
        ...noStore,
        "Content-Type": servedType(f.media_type),
        "Content-Disposition": disposition("inline", f.filename),
        "Content-Security-Policy": "sandbox; default-src 'none'",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    return failure(e);
  }
}
