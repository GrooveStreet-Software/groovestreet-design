/**
 * Small, dependency-free helpers shared by the server API routes.
 *
 * These are deliberately conservative: they block obvious cross-site form
 * submissions, add a per-process rate limit and normalise user input before it
 * is forwarded to a third party.
 */

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfter?: number;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function getClientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const candidate =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";

  return candidate.slice(0, 64);
}

export function isTrustedOrigin(request: Request) {
  try {
    const requestUrl = new URL(request.url);
    const allowed = new Set([requestUrl.origin]);
    const configured = process.env.NEXT_PUBLIC_SITE_URL;

    if (configured) {
      allowed.add(new URL(configured).origin);
    }

    const forwardedHost = request.headers
      .get("x-forwarded-host")
      ?.split(",")[0]
      ?.trim();
    const host = forwardedHost || request.headers.get("host");
    const forwardedProto = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim();

    if (host) {
      allowed.add(
        `${forwardedProto || requestUrl.protocol.replace(":", "")}://${host}`
      );
    }

    const origin = request.headers.get("origin");
    if (origin) {
      if (origin === "null" || !allowed.has(origin)) return false;
    }

    const fetchSite = request.headers.get("sec-fetch-site");
    if (fetchSite === "cross-site") return false;

    return true;
  } catch {
    return false;
  }
}

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();

  if (buckets.size > 5_000) {
    for (const [bucketKey, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(bucketKey);
    }
  }

  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }

  if (current.count >= limit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return { allowed: true, remaining: limit - current.count };
}

export function hasOversizedBody(request: Request, maxBytes: number) {
  const header = request.headers.get("content-length");
  if (!header) return false;

  const length = Number(header);
  return Number.isFinite(length) && length > maxBytes;
}

export function cleanSingleLine(value: string, maxLength: number) {
  return value
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function cleanMultiline(value: string, maxLength: number) {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLength);
}

export function cleanFileName(name: string) {
  const base = name.split(/[\\/]/).pop() || "file";
  const safe = base
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/[^A-Za-z0-9._ ()\-]/g, "_")
    .slice(0, 120);

  return safe || "file";
}
