import type { Locale } from "@/lib/locale";
import { bannerText, type PlatformBanner } from "@/domains/console/banner";
import { Icon } from "./icons";

/**
 * Hub, step 9 (11/12/2026): the platform's banner at the top of the pages of
 * an organisation (a maintenance, a notice). It is the platform speaking, not
 * the club: it carries no action and cannot be mistaken for the red support
 * banner, which stays above it.
 */
export function PlatformNotice({
  locale,
  banner,
}: {
  locale: Locale;
  banner: PlatformBanner;
}) {
  return (
    <p className="platform-notice" role="status" data-level={banner.level}>
      <Icon name={banner.level === "warning" ? "alert" : "info"} size={16} />{" "}
      {bannerText(banner.texts, locale)}
    </p>
  );
}
