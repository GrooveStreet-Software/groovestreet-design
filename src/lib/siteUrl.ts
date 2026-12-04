import { routing } from "@/i18n/routing";

// The public address of the site, used for canonical links and social cards.
// NEXT_PUBLIC_* values are compiled into the build, so changing it means
// building again.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3030"
).replace(/\/+$/, "");

/**
 * Clean, locale-aware paths. The default locale has no prefix, so English
 * lives at `/about` while French lives at `/fr/about`.
 */
export function localizedPath(locale: string, path = "") {
  const normalized =
    path && path !== "/" ? (path.startsWith("/") ? path : `/${path}`) : "";

  return locale === routing.defaultLocale
    ? normalized || "/"
    : `/${locale}${normalized}`;
}

export function localizedUrl(locale: string, path = "") {
  const localized = localizedPath(locale, path);
  return localized === "/" ? SITE_URL : `${SITE_URL}${localized}`;
}
