import type { Pool, PoolClient } from "pg";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { AccessError, type Principal } from "../access/service";
import { publish } from "../notifications/queue";
import { newsRoles, releaseEntry, type ReleaseTexts } from "../news/schema";
import { may, operatorScope, requireAccess } from "./service";
import type { BannerTexts } from "./banner";

/**
 * Hub, step 9 (11/12/2026): « Communication » (docs/HUB-PLATEFORME.md §3).
 *
 * - announcements: one message to everyone, a federation and its clubs, a
 *   country, or some roles only; counted and previewed before it leaves, then
 *   received once per person, in the application and, if chosen, by mail;
 * - the banner: one sentence at the top of the pages, between two moments;
 * - « Nouveautés » written from the screen, next to content/changelog.
 *
 * Only French is required; the reader's language falls back to it.
 */

export const announcementRoles = [
  "club_president",
  "federation_president",
  "federation_worker",
  "coach",
  "referee",
  "player",
  "guardian",
] as const;
/** The choices the screen offers: a role list each (none = every member). */
export const audiencePresets = {
  everyone: [],
  presidents: ["club_president", "federation_president"],
  staff: [
    "club_president",
    "federation_president",
    "federation_worker",
    "coach",
  ],
  coaches: ["coach"],
  referees: ["referee"],
  families: ["player", "guardian"],
} as const satisfies Record<
  string,
  readonly (typeof announcementRoles)[number][]
>;
export type AudiencePreset = keyof typeof audiencePresets;

const optional = <T extends z.ZodType>(t: T) => t.optional();
const announcementText = z.object({
  title: z.string().trim().min(3).max(90),
  body: z.string().trim().min(10).max(2000),
});
export const audience = z
  .object({
    scope: z.enum(["all", "federation", "country"]),
    federationId: z.uuid().nullable().default(null),
    countryCode: z
      .string()
      .regex(/^[A-Z]{2}$/)
      .nullable()
      .default(null),
    preset: z
      .enum(
        Object.keys(audiencePresets) as [AudiencePreset, ...AudiencePreset[]],
      )
      .default("everyone"),
  })
  .refine(
    (a) =>
      (a.scope === "federation") === !!a.federationId &&
      (a.scope === "country") === !!a.countryCode,
    { message: "INVALID_AUDIENCE" },
  );
export type Audience = z.infer<typeof audience>;
const bannerTexts = z.object({
  fr: z.string().trim().min(5).max(200),
  nl: optional(z.string().trim().max(200)),
  en: optional(z.string().trim().max(200)),
});
const releaseText = z.object({
  title: z.string().trim().min(3).max(90),
  text: z.string().trim().min(20).max(400),
});

export const communicationCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("count"), audience }),
  z.object({
    action: z.literal("announce"),
    audience,
    texts: z.object({
      fr: announcementText,
      nl: optional(announcementText),
      en: optional(announcementText),
    }),
    email: z.boolean(),
    // The number the screen showed: if it changed meanwhile, the hub sees the new one before sending.
    expected: z.int().min(1),
  }),
  z.object({
    action: z.literal("banner"),
    federationId: z.uuid().nullable(),
    level: z.enum(["info", "warning"]),
    texts: bannerTexts,
    startsAt: z.iso.datetime({ offset: true }),
    endsAt: z.iso.datetime({ offset: true }),
  }),
  z.object({ action: z.literal("bannerStop"), id: z.uuid() }),
  z.object({
    action: z.literal("release"),
    day: z.iso.date(),
    roles: z.array(z.enum(newsRoles)).min(1).max(newsRoles.length),
    link: z
      .string()
      .regex(/^\/[a-z0-9/_-]*$/)
      .max(80),
    texts: z.object({
      fr: releaseText,
      nl: optional(releaseText),
      en: optional(releaseText),
    }),
  }),
  z.object({
    action: z.literal("releasePublish"),
    id: z.string().regex(/^\d{4}-\d{2}-\d{2}-hub-[a-z0-9]{6,12}$/),
  }),
  z.object({
    action: z.literal("releaseWithdraw"),
    id: z.string().regex(/^\d{4}-\d{2}-\d{2}-hub-[a-z0-9]{6,12}$/),
  }),
]);
export type CommunicationCommand = z.infer<typeof communicationCommand>;

type Recipient = {
  user_id: string;
  organization_id: string;
  email: string;
  name: string;
  organization: string;
  locale: string;
};
/**
 * Who an announcement reaches: the active members of the active organisations
 * (never the demo, never a suspended one), once each. A person in two clubs
 * receives it in one, a club before a federation.
 */
async function recipients(c: PoolClient, a: Audience): Promise<Recipient[]> {
  return (
    await c.query(
      `SELECT DISTINCT ON (m.user_id) m.user_id,m.organization_id,u.email,u.name,o.name AS organization,COALESCE(p.locale,'fr') AS locale
         FROM organization_membership m
         JOIN "user" u ON u.id=m.user_id AND u.active
         JOIN organization o ON o.id=m.organization_id AND o.suspended_at IS NULL AND NOT o.is_demo
         LEFT JOIN person p ON p.user_id=m.user_id
        WHERE m.active
          AND ($1='all' OR ($1='federation' AND (o.id=$2 OR o.federation_id=$2)) OR ($1='country' AND o.country_code=$3))
          AND (cardinality($4::text[])=0 OR EXISTS (
                SELECT 1 FROM role_assignment r WHERE r.organization_id=m.organization_id AND r.user_id=m.user_id AND r.role=ANY($4::text[])
                   AND r.revoked_at IS NULL AND r.valid_from<=now() AND (r.valid_until IS NULL OR r.valid_until>now())))
        ORDER BY m.user_id,(o.kind='club') DESC,m.created_at`,
      [a.scope, a.federationId, a.countryCode, [...audiencePresets[a.preset]]],
    )
  ).rows as Recipient[];
}
const lang = (l: string) => (l === "nl" || l === "en" ? l : "fr");

export async function communicationExecute(
  db: Pool,
  p: Principal,
  input: CommunicationCommand,
) {
  return operatorScope(db, p, async (c, o) => {
    if (input.action === "count") {
      requireAccess(o, "communication", "read");
      const list = await recipients(c, input.audience);
      return {
        recipients: list.length,
        organizations: new Set(list.map((r) => r.organization_id)).size,
      };
    }
    requireAccess(o, "communication", "write");
    const journal = (
      kind: string,
      payload: Record<string, unknown>,
      organizationId: string | null = null,
    ) =>
      c.query(
        "INSERT INTO platform_action(operator_id,organization_id,kind,payload) VALUES($1,$2,$3,$4)",
        [o.userId, organizationId, kind, JSON.stringify(payload)],
      );
    if (input.action === "announce") {
      const a = input.audience;
      if (
        a.federationId &&
        !(
          await c.query(
            "SELECT 1 FROM organization WHERE id=$1 AND kind='federation'",
            [a.federationId],
          )
        ).rowCount
      )
        throw new AccessError("NOT_FOUND", 404);
      if (
        a.countryCode &&
        !(await c.query("SELECT 1 FROM country WHERE code=$1", [a.countryCode]))
          .rowCount
      )
        throw new AccessError("NOT_FOUND", 404);
      const list = await recipients(c, a);
      if (!list.length) throw new AccessError("NO_RECIPIENTS", 409);
      if (list.length !== input.expected)
        throw new AccessError("RECIPIENTS_CHANGED", 409);
      const id = (
        await c.query(
          "INSERT INTO hub_announcement(scope,federation_id,country_code,roles,preset,texts,email,recipients,sent_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id",
          [
            a.scope,
            a.federationId,
            a.countryCode,
            [...audiencePresets[a.preset]],
            a.preset,
            JSON.stringify(input.texts),
            input.email,
            list.length,
            o.userId,
          ],
        )
      ).rows[0].id as string;
      const base = process.env.BETTER_AUTH_URL ?? "";
      for (const r of list) {
        const l = lang(r.locale),
          text = input.texts[l] ?? input.texts.fr;
        await publish(c, {
          organizationId: r.organization_id,
          userId: r.user_id,
          email: r.email,
          kind: "platform_announcement",
          category: "administrative",
          eventKey: `announcement:${id}`,
          resourceType: "announcement",
          resourceId: id,
          locale: l,
          skipEmail: !input.email,
          variables: {
            name: r.name,
            organization: r.organization,
            url: `${base}/${l}/notifications`,
            title: text.title,
            message: text.body,
          },
        });
      }
      // The journal keeps the audience and the count, never the people.
      await journal(
        "announcement.send",
        {
          announcementId: id,
          scope: a.scope,
          preset: a.preset,
          recipients: list.length,
          email: input.email,
        },
        a.federationId,
      );
      return { id, recipients: list.length };
    }
    if (input.action === "banner") {
      const starts = new Date(input.startsAt),
        ends = new Date(input.endsAt);
      if (ends <= starts) throw new AccessError("INVALID_PERIOD", 400);
      if (ends <= new Date()) throw new AccessError("PERIOD_PAST", 400);
      if (
        input.federationId &&
        !(
          await c.query(
            "SELECT 1 FROM organization WHERE id=$1 AND kind='federation'",
            [input.federationId],
          )
        ).rowCount
      )
        throw new AccessError("NOT_FOUND", 404);
      const texts: BannerTexts = {
        fr: input.texts.fr,
        ...(input.texts.nl ? { nl: input.texts.nl } : {}),
        ...(input.texts.en ? { en: input.texts.en } : {}),
      };
      const id = (
        await c.query(
          "INSERT INTO hub_banner(federation_id,level,texts,starts_at,ends_at,created_by) VALUES($1,$2,$3,$4,$5,$6) RETURNING id",
          [
            input.federationId,
            input.level,
            JSON.stringify(texts),
            starts,
            ends,
            o.userId,
          ],
        )
      ).rows[0].id as string;
      await journal(
        "banner.set",
        {
          bannerId: id,
          level: input.level,
          startsAt: starts.toISOString(),
          endsAt: ends.toISOString(),
        },
        input.federationId,
      );
      return { id };
    }
    if (input.action === "bannerStop") {
      const r = await c.query(
        "UPDATE hub_banner SET stopped_at=now(),stopped_by=$2 WHERE id=$1 AND stopped_at IS NULL AND ends_at>now() RETURNING federation_id",
        [input.id, o.userId],
      );
      if (!r.rowCount) throw new AccessError("NOT_FOUND", 404);
      await journal(
        "banner.stop",
        { bannerId: input.id },
        r.rows[0].federation_id,
      );
      return { ok: true };
    }
    if (input.action === "release") {
      const texts: ReleaseTexts = {
        fr: input.texts.fr,
        ...(input.texts.nl ? { nl: input.texts.nl } : {}),
        ...(input.texts.en ? { en: input.texts.en } : {}),
      };
      const id = `${input.day}-hub-${randomBytes(4).toString("hex")}`;
      // The same check as a file of content/changelog: what the hub writes, the « Nouveautés » page can show.
      if (
        !releaseEntry({
          id,
          day: input.day,
          roles: input.roles,
          link: input.link,
          texts,
        })
      )
        throw new AccessError("INVALID_INPUT", 400);
      await c.query(
        "INSERT INTO hub_release(id,day,roles,link,texts,created_by) VALUES($1,$2,$3,$4,$5,$6)",
        [
          id,
          input.day,
          input.roles,
          input.link,
          JSON.stringify(texts),
          o.userId,
        ],
      );
      await journal("release.draft", { releaseId: id });
      return { id };
    }
    if (input.action === "releasePublish") {
      const r = await c.query(
        "UPDATE hub_release SET published_at=now(),published_by=$2 WHERE id=$1 AND published_at IS NULL AND withdrawn_at IS NULL",
        [input.id, o.userId],
      );
      if (!r.rowCount) throw new AccessError("NOT_FOUND", 404);
      await journal("release.publish", { releaseId: input.id });
      return { ok: true };
    }
    const r = await c.query(
      "UPDATE hub_release SET withdrawn_at=now(),withdrawn_by=$2 WHERE id=$1 AND withdrawn_at IS NULL",
      [input.id, o.userId],
    );
    if (!r.rowCount) throw new AccessError("NOT_FOUND", 404);
    await journal("release.withdraw", { releaseId: input.id });
    return { ok: true };
  });
}

/** The three pages' data: what was sent, what shows, what was written. */
export async function communicationView(db: Pool, p: Principal) {
  return operatorScope(
    db,
    p,
    async (c, o) => {
      const announcements = (
        await c.query(
          `SELECT a.id,a.scope,f.name AS federation,a.country_code,a.preset,a.texts->'fr'->>'title' AS title,a.email,a.recipients,a.sent_at,u.name AS sent_by,
                  (SELECT count(*)::int FROM app_notification n WHERE n.resource_type='announcement' AND n.resource_id=a.id::text AND n.read_at IS NOT NULL) AS read
             FROM hub_announcement a JOIN "user" u ON u.id=a.sent_by LEFT JOIN organization f ON f.id=a.federation_id ORDER BY a.sent_at DESC LIMIT 50`,
        )
      ).rows as {
        id: string;
        scope: string;
        federation: string | null;
        country_code: string | null;
        preset: string;
        title: string;
        email: boolean;
        recipients: number;
        sent_at: string;
        sent_by: string;
        read: number;
      }[];
      const banners = (
        await c.query(
          `SELECT b.id,b.level,b.texts,b.starts_at,b.ends_at,b.stopped_at,f.name AS federation,u.name AS created_by,
                  (b.stopped_at IS NULL AND b.starts_at<=now() AND b.ends_at>now()) AS showing,
                  (b.stopped_at IS NULL AND b.ends_at>now()) AS running
             FROM hub_banner b JOIN "user" u ON u.id=b.created_by LEFT JOIN organization f ON f.id=b.federation_id ORDER BY b.created_at DESC LIMIT 30`,
        )
      ).rows as {
        id: string;
        level: "info" | "warning";
        texts: BannerTexts;
        starts_at: string;
        ends_at: string;
        stopped_at: string | null;
        federation: string | null;
        created_by: string;
        showing: boolean;
        running: boolean;
      }[];
      const releases = (
        await c.query(
          `SELECT r.id,to_char(r.day,'YYYY-MM-DD') AS day,r.roles,r.link,r.texts,r.published_at,r.withdrawn_at,u.name AS created_by,
                  (SELECT count(*)::int FROM user_news_read x WHERE x.entry_id=r.id) AS read
             FROM hub_release r JOIN "user" u ON u.id=r.created_by ORDER BY r.created_at DESC LIMIT 50`,
        )
      ).rows as {
        id: string;
        day: string;
        roles: string[];
        link: string;
        texts: ReleaseTexts;
        published_at: string | null;
        withdrawn_at: string | null;
        created_by: string;
        read: number;
      }[];
      const federations = (
        await c.query(
          "SELECT id,name FROM organization WHERE kind='federation' AND NOT is_demo ORDER BY name",
        )
      ).rows as { id: string; name: string }[];
      const countries = (
        await c.query(
          "SELECT DISTINCT o.country_code AS code FROM organization o WHERE NOT o.is_demo ORDER BY 1",
        )
      ).rows.map((r) => r.code as string);
      return {
        announcements,
        banners,
        releases,
        federations,
        countries,
        presets: Object.keys(audiencePresets) as AudiencePreset[],
        canWrite: may(o, "communication", "write"),
      };
    },
    "communication",
  );
}
