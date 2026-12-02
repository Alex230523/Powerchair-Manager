import { getDb } from "@/lib/db";
import { sylasRoute } from "@/lib/sylas-api";
import { sylasMetrics } from "@/domains/sylas/service";
export const dynamic = "force-dynamic";

/** SYLAS contract v1.0 (02/12/2026): the platform's figures, counts and sums only; a key of SYLAS only. */
export async function GET(request: Request) {
  return sylasRoute(request, () => sylasMetrics(getDb()));
}
