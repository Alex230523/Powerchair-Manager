import { z } from "zod";
import { getDb } from "@/lib/db";
import { batchFile } from "@/domains/expenses/service";
import { disposition, failure, noStore, principalCounted } from "@/lib/http";
import { assertModule } from "@/domains/club/governance";
export const dynamic = "force-dynamic";

/** Le fichier de virements SEPA (pain.001) d'un lot de remboursements, à importer dans la banque. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const p = await principalCounted(request, "user-export");
    await assertModule(getDb(), p, "finance");
    const f = await batchFile(getDb(), p, z.uuid().parse((await params).id));
    return new Response(f.xml, {
      headers: { ...noStore, "Content-Type": "application/xml; charset=utf-8", "Content-Disposition": disposition("attachment", f.filename), "X-Content-Type-Options": "nosniff" },
    });
  } catch (e) {
    return failure(e);
  }
}
