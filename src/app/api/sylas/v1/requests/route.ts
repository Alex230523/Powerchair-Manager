import { getDb } from "@/lib/db";
import { sylasRoute } from "@/lib/sylas-api";
import { sylasRequests } from "@/domains/sylas/service";
import { parsePageQuery } from "@/domains/sylas/schema";
export const dynamic = "force-dynamic";

/** SYLAS contract v1.0 (02/12/2026): the support tickets as requests, page by page, never a message; a key of SYLAS only. */
export async function GET(request: Request) {
  return sylasRoute(request, (params) => sylasRequests(getDb(), parsePageQuery(params)));
}
