import { sylasRoute } from "@/lib/sylas-api";
import { sylasInfo } from "@/domains/sylas/service";
export const dynamic = "force-dynamic";

/** SYLAS contract v1.0 (02/12/2026): who answers and what it can do; a key of SYLAS only, never a session. */
export async function GET(request: Request) {
  return sylasRoute(request, async () => sylasInfo());
}
