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
  try {
    const res = await fetch(target, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Token ${secret}` },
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
    return NextResponse.json({ status: res.status, url: target, body: parsed });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed";
    return NextResponse.json({ status: 0, url: target, body: { error: message } });
  }
}
