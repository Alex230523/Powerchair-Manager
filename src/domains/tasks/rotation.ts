import type { Pool } from "pg";
import { z } from "zod";
import { audit, AccessError, type Principal } from "../access/service";
import {
  insertTask,
  scope,
  setTaskAssignees,
  tellTaskResponsible,
  type Scope,
} from "./service";
import { kindOf } from "./schema";
import { eventKinds } from "./rotation-kinds";

/**
 * Sport Easy, step 5 (docs/SPORT-EASY.md): rotating tasks, built on the
 * club's to-do. A rotation is a task type (« Goûter », « Lessive des
 * maillots »), a team and the people who take turns. « Répartir » gives each
 * coming event of the team its task, an ordinary task of the « Événements »
 * category linked to the event, to the person who has had it the fewest
 * times (then the longest ago, then the list's order), skipping whoever said
 * they will be absent. Once created, the task lives like any other: ticked,
 * commented, given to someone else. Planners only.
 */
const id = z.uuid();
export const rotationCommand = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save"),
    id: id.nullable().default(null),
    teamId: id,
    title: z.string().trim().min(2).max(120),
    eventKinds: z.array(z.enum(eventKinds)).max(eventKinds.length).default([]),
    perEvent: z.number().int().min(1).max(5).default(1),
    members: z.array(id).min(1).max(60),
  }),
  z.object({ action: z.literal("archive"), id }),
  /** The coming weeks to cover; a task already given for an event is never given again. */
  z.object({
    action: z.literal("distribute"),
    id,
    weeks: z.number().int().min(1).max(26).default(8),
  }),
]);
export type RotationCommand = z.infer<typeof rotationCommand>;

/**
 * Who takes the next turn: the fewest turns so far, then the oldest last turn
 * (never first), then the list's order; the absent are skipped. Pure.
 */
export function nextTurn(
  members: string[],
  turns: Map<string, number>,
  last: Map<string, string>,
  absent: Set<string>,
  n: number,
) {
  return members
    .map((m, i) => ({ m, i }))
    .filter(({ m }) => !absent.has(m))
    .sort(
      (a, b) =>
        (turns.get(a.m) ?? 0) - (turns.get(b.m) ?? 0) ||
        (last.get(a.m) ?? "").localeCompare(last.get(b.m) ?? "") ||
        a.i - b.i,
    )
    .slice(0, n)
    .map(({ m }) => m);
}
export const rotationKey = (rotation: string, event: string) =>
  `rotation:${rotation}:${event}`;

type Rotation = {
  id: string;
  team_id: string;
  title: string;
  event_kinds: string[];
  per_event: number;
  members: string[];
};
function planner(s: Scope) {
  if (s.federation || !s.manage) throw new AccessError("FORBIDDEN");
}
/** Turns given so far, done or not, and the day of each one's last turn. */
async function turnsOf(s: Scope, rotation: string) {
  const rows = (
    await s.c.query(
      `SELECT a.profile_id,count(*)::int AS turns,count(*) FILTER (WHERE t.status='done')::int AS done,max(t.due_on)::text AS last
         FROM task t JOIN task_assignee a ON a.task_id=t.id
        WHERE t.organization_id=$1 AND t.source_key LIKE $2 AND a.profile_id IS NOT NULL GROUP BY a.profile_id`,
      [s.org, `rotation:${rotation}:%`],
    )
  ).rows as { profile_id: string; turns: number; done: number; last: string }[];
  return rows;
}

export async function rotationsView(db: Pool, p: Principal) {
  return scope(db, p, false, async (s) => {
    planner(s);
    const rotations = (
      await s.c.query(
        "SELECT r.id,r.team_id,t.name AS team,r.title,r.event_kinds,r.per_event,r.members,r.version FROM task_rotation r JOIN team t ON t.id=r.team_id WHERE r.organization_id=$1 AND NOT r.archived ORDER BY t.name,r.title",
        [s.org],
      )
    ).rows as (Rotation & { team: string; version: number })[];
    const names = new Map(
      (
        await s.c.query(
          "SELECT id,full_name FROM club_person WHERE organization_id=$1 AND id=ANY($2::uuid[])",
          [s.org, rotations.flatMap((r) => r.members)],
        )
      ).rows.map((r) => [r.id as string, r.full_name as string]),
    );
    const out = [];
    for (const r of rotations) {
      const turns = new Map(
        (await turnsOf(s, r.id)).map((x) => [x.profile_id, x]),
      );
      const next = (
        await s.c.query(
          `SELECT t.id,t.due_on::text AS due_on,e.title AS event,COALESCE(array_agg(cp.full_name ORDER BY cp.full_name) FILTER (WHERE cp.id IS NOT NULL),'{}') AS people
             FROM task t LEFT JOIN calendar_event e ON e.id=t.event_id LEFT JOIN task_assignee a ON a.task_id=t.id LEFT JOIN club_person cp ON cp.id=a.profile_id
            WHERE t.organization_id=$1 AND t.source_key LIKE $2 AND t.status<>'done' AND t.due_on>=CURRENT_DATE
            GROUP BY t.id,e.title ORDER BY t.due_on LIMIT 8`,
          [s.org, `rotation:${r.id}:%`],
        )
      ).rows as {
        id: string;
        due_on: string;
        event: string | null;
        people: string[];
      }[];
      out.push({
        ...r,
        // « Présences par tâche »: how many turns each one had, and did.
        members: r.members.map((m) => ({
          id: m,
          name: names.get(m) ?? "",
          turns: turns.get(m)?.turns ?? 0,
          done: turns.get(m)?.done ?? 0,
          last: turns.get(m)?.last ?? null,
        })),
        next,
      });
    }
    // The people a rotation may list: the current players of each team, then its coaches.
    const squads = (
      await s.c.query(
        `SELECT tm.team_id,cp.id,cp.full_name FROM team_membership tm JOIN club_person cp ON cp.id=tm.profile_id
           JOIN team t ON t.id=tm.team_id JOIN season se ON se.id=t.season_id
          WHERE tm.organization_id=$1 AND NOT tm.cancelled AND tm.closed_at IS NULL AND tm.starts_on<=CURRENT_DATE AND (tm.ends_on IS NULL OR tm.ends_on>=CURRENT_DATE)
            AND NOT t.archived AND NOT se.archived AND cp.status='active'
          ORDER BY tm.role='coach',cp.full_name`,
        [s.org],
      )
    ).rows as { team_id: string; id: string; full_name: string }[];
    const teams = (
      await s.c.query(
        "SELECT t.id,t.name FROM team t JOIN season se ON se.id=t.season_id WHERE t.organization_id=$1 AND NOT t.archived AND NOT se.archived ORDER BY t.name",
        [s.org],
      )
    ).rows as {
      id: string;
      name: string;
    }[];
    return {
      organization_id: s.org,
      rotations: out,
      teams: teams.map((t) => ({
        ...t,
        people: squads
          .filter((x) => x.team_id === t.id)
          .map(({ id, full_name }) => ({ id, full_name })),
      })),
    };
  });
}

export async function rotationsExecute(
  db: Pool,
  p: Principal,
  cmd: RotationCommand,
  expected: string,
) {
  return scope(
    db,
    p,
    true,
    async (s) => {
      planner(s);
      if (cmd.action === "save") {
        if (
          !(
            await s.c.query(
              "SELECT 1 FROM team WHERE id=$1 AND organization_id=$2",
              [cmd.teamId, s.org],
            )
          ).rowCount
        )
          throw new AccessError("NOT_FOUND", 404);
        const members = [...new Set(cmd.members)];
        if (
          (
            await s.c.query(
              "SELECT count(*)::int AS n FROM club_person WHERE organization_id=$1 AND status='active' AND id=ANY($2::uuid[])",
              [s.org, members],
            )
          ).rows[0].n !== members.length
        )
          throw new AccessError("NOT_FOUND", 404);
        const row = cmd.id
          ? (
              await s.c.query(
                "UPDATE task_rotation SET team_id=$3,title=$4,event_kinds=$5,per_event=$6,members=$7,version=version+1 WHERE id=$1 AND organization_id=$2 AND NOT archived RETURNING id",
                [
                  cmd.id,
                  s.org,
                  cmd.teamId,
                  cmd.title,
                  cmd.eventKinds,
                  cmd.perEvent,
                  members,
                ],
              )
            ).rows[0]
          : (
              await s.c.query(
                "INSERT INTO task_rotation(organization_id,team_id,title,event_kinds,per_event,members,created_by) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id",
                [
                  s.org,
                  cmd.teamId,
                  cmd.title,
                  cmd.eventKinds,
                  cmd.perEvent,
                  members,
                  s.userId,
                ],
              )
            ).rows[0];
        if (!row) throw new AccessError("NOT_FOUND", 404);
        await audit(
          s.c,
          s.org,
          s.userId,
          cmd.id ? "task.rotation.updated" : "task.rotation.created",
          row.id,
        );
        // A new rotation gives the coming eight weeks at once.
        const created = cmd.id ? 0 : await distribute(s, row.id, 8);
        return { ok: true as const, id: row.id as string, created };
      }
      if (cmd.action === "archive") {
        if (
          !(
            await s.c.query(
              "UPDATE task_rotation SET archived=true WHERE id=$1 AND organization_id=$2",
              [cmd.id, s.org],
            )
          ).rowCount
        )
          throw new AccessError("NOT_FOUND", 404);
        await audit(s.c, s.org, s.userId, "task.rotation.archived", cmd.id);
        return { ok: true as const, id: cmd.id, created: 0 };
      }
      const created = await distribute(s, cmd.id, cmd.weeks);
      await audit(s.c, s.org, s.userId, "task.rotation.distributed", cmd.id, {
        created,
      });
      return { ok: true as const, id: cmd.id, created };
    },
    expected,
  );
}

async function distribute(s: Scope, rotationId: string, weeks: number) {
  const r = (
    await s.c.query(
      "SELECT id,team_id,title,event_kinds,per_event,members FROM task_rotation WHERE id=$1 AND organization_id=$2 AND NOT archived FOR UPDATE",
      [rotationId, s.org],
    )
  ).rows[0] as Rotation | undefined;
  if (!r) throw new AccessError("NOT_FOUND", 404);
  const events = (
    await s.c.query(
      `SELECT e.id,(e.starts_at AT TIME ZONE 'Europe/Brussels')::date::text AS day,
              EXISTS (SELECT 1 FROM task t WHERE t.organization_id=e.organization_id AND t.source_key=$5 || e.id::text) AS given
         FROM calendar_event e
        WHERE e.organization_id=$1 AND e.team_id=$2 AND e.status<>'cancelled' AND e.starts_at>=now() AND e.starts_at<now()+make_interval(weeks => $3)
          AND (cardinality($4::text[])=0 OR e.kind=ANY($4::text[]))
        ORDER BY e.starts_at,e.id`,
      [s.org, r.team_id, weeks, r.event_kinds, `rotation:${r.id}:`],
    )
  ).rows as { id: string; day: string; given: boolean }[];
  const past = await turnsOf(s, r.id);
  const turns = new Map(past.map((x) => [x.profile_id, x.turns])),
    last = new Map(past.map((x) => [x.profile_id, x.last]));
  let created = 0;
  for (const e of events) {
    if (e.given) continue;
    const absent = new Set(
      (
        await s.c.query(
          "SELECT i.profile_id FROM attendance_invitation i JOIN attendance_register g ON g.id=i.register_id WHERE g.event_id=$1 AND i.response='absent' AND i.withdrawn_at IS NULL",
          [e.id],
        )
      ).rows.map((x) => x.profile_id as string),
    );
    const people = nextTurn(r.members, turns, last, absent, r.per_event);
    if (!people.length) continue;
    const task = (
      await insertTask(s, {
        kind: kindOf("events"),
        category: "events",
        title: r.title,
        detail: "",
        due: e.day,
        responsible: { profile: null, user: null },
        links: { eventId: e.id },
        origin: "manual",
        team: r.team_id,
        sourceKey: rotationKey(r.id, e.id),
        sourceKind: "rotation",
      })
    ).rows[0];
    if (!task) continue;
    await setTaskAssignees(s, task.id, people, []);
    await tellTaskResponsible(s.c, s.org, s.userId, task.id);
    for (const m of people) {
      turns.set(m, (turns.get(m) ?? 0) + 1);
      last.set(m, e.day);
    }
    created++;
  }
  return created;
}
