import type { Pool, PoolClient } from "pg";

/**
 * Hub, step 9 (11/12/2026): the banner the platform shows at the top of the
 * pages of an organisation. Read by the workspace, so it imports nothing of
 * the hub (no import cycle with the access domain).
 *
 * A banner for everyone, or for one federation: then its clubs see it too.
 * The one written for this organisation's federation wins over the general
 * one; the newest wins between two of the same kind.
 */
export type BannerTexts = { fr: string; nl?: string; en?: string };
export type PlatformBanner = {
  id: string;
  level: "info" | "warning";
  texts: BannerTexts;
  ends_at: string;
};

export async function platformBanner(
  db: Pool | PoolClient,
  organizationId: string | null,
): Promise<PlatformBanner | null> {
  const row = (
    await db.query(
      `SELECT b.id,b.level,b.texts,b.ends_at FROM hub_banner b
        WHERE b.stopped_at IS NULL AND b.starts_at<=now() AND b.ends_at>now()
          AND (b.federation_id IS NULL OR ($1::uuid IS NOT NULL AND b.federation_id IN (SELECT o.id FROM organization o WHERE o.id=$1 UNION SELECT o.federation_id FROM organization o WHERE o.id=$1)))
        ORDER BY (b.federation_id IS NOT NULL) DESC,b.created_at DESC LIMIT 1`,
      [organizationId],
    )
  ).rows[0] as
    | {
        id: string;
        level: "info" | "warning";
        texts: BannerTexts;
        ends_at: Date;
      }
    | undefined;
  return row
    ? {
        id: row.id,
        level: row.level,
        texts: row.texts,
        ends_at: new Date(row.ends_at).toISOString(),
      }
    : null;
}

/** The sentence in the reader's language, French when the hub wrote no other. */
export const bannerText = (texts: BannerTexts, locale: "fr" | "nl" | "en") =>
  texts[locale]?.trim() || texts.fr;
