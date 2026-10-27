/**
 * Points a checkout URL from `user-login` (or a pasted payment link) at another
 * Payr frontend, for example `http://localhost:3000`, keeping every query
 * parameter. Also fixes the backend's `/thirdparty` path to `/third-party`.
 * Other URLs (for example short links) are returned unchanged.
 */
export function rewriteCheckoutUrl(url: string, hostOverride: string): string {
  const parsed = new URL(url);
  if (!/^\/(thirdparty|third-party)(\/|$)/.test(parsed.pathname)) return parsed.toString();
  parsed.pathname = parsed.pathname.replace(/^\/thirdparty(\/|$)/, "/third-party$1");
  const override = hostOverride.trim();
  if (override) {
    const target = new URL(override);
    parsed.protocol = target.protocol;
    parsed.host = target.host;
  }
  return parsed.toString();
}

/** Adds `tenancy_id` the way partners do; leaves the URL alone when empty. */
export function appendTenancyId(url: string, tenancyId: string | null | undefined): string {
  if (!tenancyId) return url;
  const parsed = new URL(url);
  parsed.searchParams.set("tenancy_id", tenancyId);
  return parsed.toString();
}

/** The origin `postMessage` events from this checkout will come from. */
export function checkoutOrigin(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}
