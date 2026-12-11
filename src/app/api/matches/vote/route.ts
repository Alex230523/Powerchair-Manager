import { getDb } from "@/lib/db";
import {
  matchVoteCommand,
  matchVoteExecute,
  matchVoteView,
} from "@/domains/competitions/match-vote";
import { principalIn, origin, bounded, noStore, failure } from "@/lib/http";
import { z } from "zod";
export const dynamic = "force-dynamic";
/** Sport Easy, step 4: the man of the match (?id=) and the coach's marks. */
export async function GET(request: Request) {
  try {
    const id = z.uuid().parse(new URL(request.url).searchParams.get("id"));
    return Response.json(
      await matchVoteView(getDb(), await principalIn(request, "matches"), id),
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
      await matchVoteExecute(getDb(), p, matchVoteCommand.parse(body)),
      { headers: noStore },
    );
  } catch (e) {
    return failure(e);
  }
}
