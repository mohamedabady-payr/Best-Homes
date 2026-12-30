import { NextRequest, NextResponse } from "next/server";
import { isAllowedApiUrl, PAYR_PATHS, type PayrPath } from "@/lib/payrProxy";

/**
 * Forwards one partner call (onboarding or user-login) to the Payr API with the
 * secret typed into the console. The secret is never stored or logged here.
 */
export async function POST(request: NextRequest) {
  let input: { apiUrl?: string; secret?: string; path?: string; body?: unknown };
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { apiUrl, secret, path, body } = input;
  if (!path || !PAYR_PATHS.includes(path as PayrPath)) {
    return NextResponse.json({ error: `path must be one of ${PAYR_PATHS.join(", ")}` }, { status: 400 });
  }
  if (!apiUrl || !isAllowedApiUrl(apiUrl)) {
    return NextResponse.json({ error: "apiUrl is not an allowed Payr API host" }, { status: 400 });
  }
  if (!secret) {
    return NextResponse.json({ error: "Partner secret is required" }, { status: 400 });
  }

  const target = `${apiUrl.replace(/\/+$/, "")}/thirdparty/${path}/`;
  // Correlation id to pair the outbound request and response in Cloudflare logs.
  const reqId = crypto.randomUUID();
  // Outbound request to the Payr backend. The secret / Authorization header is intentionally never logged.
  console.log(
    JSON.stringify({ tag: "payr:outbound:req", reqId, method: "POST", target, path, body: body ?? {} }),
  );
  const startedAt = Date.now();
  try {
    const res = await fetch(target, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Token ${secret}`,
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:124.0) Gecko/20100101 Firefox/124.0",
      },
      body: JSON.stringify(body ?? {}),
      cache: "no-store",
    });
    const text = await res.text();
    let parsed: unknown = text;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      // Non-JSON error pages are returned as text.
    }
    // Outbound response from the Payr backend.
    console.log(
      JSON.stringify({
        tag: "payr:outbound:res",
        reqId,
        target,
        status: res.status,
        ms: Date.now() - startedAt,
        body: typeof parsed === "string" ? parsed.slice(0, 2000) : parsed,
      }),
    );
    return NextResponse.json({ status: res.status, url: target, body: parsed });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed";
    // Network-level failure reaching Payr (DNS, TLS, timeout, etc.).
    console.log(
      JSON.stringify({ tag: "payr:outbound:error", reqId, target, ms: Date.now() - startedAt, error: message }),
    );
    return NextResponse.json({ status: 0, url: target, body: { error: message } });
  }
}
