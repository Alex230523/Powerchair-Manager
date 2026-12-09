import type { Pool } from "pg";
import type { Principal } from "../src/domains/access/service";
import { matchExecute } from "../src/domains/competitions/service";
import { journeyExecute } from "../src/domains/competitions/journey";

/**
 * Multi-sport, step 8d (docs/MULTI-SPORT.md): the hockey demo, added by
 * `npm run demo:seed` beside the powerchair one, also to a demo that
 * already exists. A hockey federation and club, marked « démo », whose
 * president is hockey@demo.pfm: a Super League team of seven players with
 * their classes (points) and sticks, licensed for the season, and a match
 * in five days whose line-up is ready (5 starters, 11.5 points, 3 hand
 * sticks). Nothing happens when the club is already there.
 */
export const HOCKEY_CLUB = "Club démo Hockey";
export const HOCKEY_FEDERATION = "Hockey fauteuil (démo)";
export const hockeyAccount = { email: "hockey@demo.pfm", name: "Robin Claes", profile: "Présidence · Club démo Hockey" };

const players: { name: string; klass: string; stick: "hand" | "t_stick"; jersey: number; starter: boolean }[] = [
  { name: "Wout Vermeulen", klass: "4", stick: "hand", jersey: 1, starter: true },
  { name: "Ines Lemaire", klass: "3", stick: "hand", jersey: 4, starter: true },
  { name: "Bram De Vos", klass: "2", stick: "hand", jersey: 7, starter: true },
  { name: "Lina Moreau", klass: "1.5", stick: "t_stick", jersey: 10, starter: true },
  { name: "Tibo Goossens", klass: "1", stick: "t_stick", jersey: 12, starter: true },
  { name: "Zoé Martens", klass: "2.5", stick: "hand", jersey: 15, starter: false },
  { name: "Jonas Lefèvre", klass: "0.5", stick: "t_stick", jersey: 18, starter: false },
];

export async function seedHockey(db: Pool, deps: { signUp: (email: string, name: string) => Promise<string>; principal: (userId: string, mandateId: string) => Promise<Principal> }) {
  if ((await db.query("SELECT 1 FROM organization WHERE name=$1 AND kind='club'", [HOCKEY_CLUB])).rowCount) {
    console.log(`« ${HOCKEY_CLUB} » existe déjà.`);
    return;
  }
  const user = await deps.signUp(hockeyAccount.email, hockeyAccount.name);
  const fed = (await db.query("INSERT INTO organization(name,kind,sport,contact_email,is_demo) VALUES($1,'federation','powerchair_hockey','hockey-federation@demo.pfm',true) RETURNING id", [HOCKEY_FEDERATION])).rows[0].id as string;
  const club = (await db.query("INSERT INTO organization(name,kind,federation_id,sport,contact_email,is_demo) VALUES($1,'club',$2,'powerchair_hockey','hockey@demo.pfm',true) RETURNING id", [HOCKEY_CLUB, fed])).rows[0].id as string;
  await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)", [club, user]);
  const mandate = (await db.query("INSERT INTO role_assignment(organization_id,user_id,role,created_by,grants) VALUES($1,$2,'club_president',$2,$3) RETURNING id", [club, user, ["people.sensitive", "documents.sensitive"]])).rows[0]
    .id as string;
  await db.query("INSERT INTO user_profile(user_id,mandate_id,name,is_default) VALUES($1,$2,$3,true)", [user, mandate, hockeyAccount.profile]);
  const now = new Date();
  const year = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const label = `${year}-${String(year + 1).slice(2)}`;
  const season = (await db.query("INSERT INTO season(organization_id,name,starts_on,ends_on) VALUES($1,$2,$3,$4) RETURNING id", [club, label, `${year}-07-01`, `${year + 1}-06-30`])).rows[0].id as string;
  const team = (
    await db.query(
      "INSERT INTO team(organization_id,season_id,name,category,level,home_location,color,competition_format) VALUES($1,$2,'Castors','Hockey','Super League','Hall sportif du Parc','teal','super_league') RETURNING id",
      [club, season],
    )
  ).rows[0].id as string;
  const ids: Record<string, string> = {};
  for (const [i, p] of players.entries()) {
    const person = (await db.query("INSERT INTO person DEFAULT VALUES RETURNING id")).rows[0].id;
    const id = (
      await db.query("INSERT INTO club_person(organization_id,person_id,full_name,birth_date,directory_roles,jersey_number) VALUES($1,$2,$3,$4,'{player}',$5) RETURNING id", [
        club,
        person,
        p.name,
        `${1990 + i * 2}-03-15`,
        p.jersey,
      ])
    ).rows[0].id as string;
    ids[p.name] = id;
    await db.query("INSERT INTO team_membership(organization_id,team_id,profile_id,role,starts_on) VALUES($1,$2,$3,'player',$4)", [club, team, id, `${year}-08-01`]);
    await db.query("INSERT INTO player_sport_profile(profile_id,organization_id,classification,stick) VALUES($1,$2,$3,$4)", [id, club, p.klass, p.stick]);
    await db.query("INSERT INTO license(federation_id,organization_id,profile_id,season,number,status,requested_by) VALUES($1,$2,$3,$4,$5,'active',$6)", [fed, club, id, label, `HD-${100 + i}`, user]);
  }
  const president = await deps.principal(user, mandate);
  const d = new Date(Date.now() + 5 * 86400000);
  const day = d.toISOString().slice(0, 10);
  const match = (await matchExecute(db, president, { action: "create", teamId: team, opponent: "Gent Hockey", home: true, kind: "league", competition: "Super League", startsAt: `${day}T14:00`, venue: "Hall sportif du Parc", calendarEventId: null, notes: "" } as never, club)) as { id: string };
  await db.query("UPDATE attendance_invitation i SET response='present' FROM attendance_register r JOIN match m ON m.calendar_event_id=r.event_id WHERE i.register_id=r.id AND m.id=$1", [match.id]);
  await journeyExecute(db, president, { action: "lineup", id: match.id, players: players.map((p) => ({ profileId: ids[p.name], starter: p.starter, position: "", jerseyNumber: p.jersey })) } as never, club);
  console.log(`« ${HOCKEY_CLUB} » est prêt.`);
}
