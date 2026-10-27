import { describe, expect, it } from "vitest";
import { buildOnboardingPayload, generateTenant, tenancyIdFromOnboarding } from "./payload";
import { isAllowedApiUrl } from "./payrProxy";

describe("generateTenant", () => {
  it("fills the fields every partner may require, with a unique email", () => {
    const a = generateTenant(new Date("2026-10-27T10:00:00Z"));
    const b = generateTenant(new Date("2026-10-27T10:00:01Z"));

    expect(a.email).not.toBe(b.email);
    expect(a.user_id).toEqual(expect.any(Number));
    expect(a.agent_id).toEqual(expect.any(Number));
    expect(a.tenant[0]).toMatchObject({ is_primary: true, frequency: "every_1_month" });
  });
});

describe("buildOnboardingPayload", () => {
  const tenant = generateTenant(new Date("2026-10-27T10:00:00Z"));

  it("omits installments unless asked", () => {
    expect(buildOnboardingPayload(tenant, { includeInstallments: false })).not.toHaveProperty(
      "installments"
    );
  });

  it("adds monthly installments in pence", () => {
    const body = buildOnboardingPayload(tenant, { includeInstallments: true });
    const rentInPence = Math.round(parseFloat(tenant.tenant[0].amount) * 100);

    expect(body.installments?.length).toBe(12);
    expect(body.installments?.[0]).toMatchObject({ installment_number: 1, amount: rentInPence });
  });
});

describe("tenancyIdFromOnboarding", () => {
  it("reads the primary tenancy id", () => {
    const body = {
      data: [{ user_id: 1, tenancies: [{ id: 7, is_primary: false }, { id: 9, is_primary: true }] }],
    };
    expect(tenancyIdFromOnboarding(body)).toBe("9");
  });

  it("returns null for other shapes", () => {
    expect(tenancyIdFromOnboarding({ message: "ok" })).toBeNull();
    expect(tenancyIdFromOnboarding("error")).toBeNull();
  });
});

describe("isAllowedApiUrl", () => {
  it.each([
    ["https://stage-api.payr.com", true],
    ["https://api.payr.com", true],
    ["http://localhost:8000", true],
    ["http://stage-api.payr.com", false],
    ["https://evil.example.com", false],
    ["https://payr.com.evil.io", false],
  ])("%s -> %s", (url, allowed) => {
    expect(isAllowedApiUrl(url)).toBe(allowed);
  });
});
