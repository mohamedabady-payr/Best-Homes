export const PAYR_PATHS = ["onboarding", "user-login"] as const;
export type PayrPath = (typeof PAYR_PATHS)[number];

const ALLOWED_HOST_SUFFIXES = [".payr.com", ".mypayr.co.uk"];
const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

/** Only Payr API hosts (https) and local backends, so the proxy can't be used for anything else. */
export function isAllowedApiUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (LOCAL_HOSTS.includes(url.hostname)) return url.protocol === "http:" || url.protocol === "https:";
  if (url.protocol !== "https:") return false;
  return ALLOWED_HOST_SUFFIXES.some((suffix) => url.hostname.endsWith(suffix));
}

export interface ProxyResult {
  status: number;
  url: string;
  body: unknown;
}

/** Calls the proxy route from the browser. */
export async function callPayr(input: {
  apiUrl: string;
  secret: string;
  path: PayrPath;
  body: unknown;
}): Promise<ProxyResult> {
  const res = await fetch("/api/payr", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!res.ok) return { status: res.status, url: "/api/payr", body: data };
  return data as ProxyResult;
}
