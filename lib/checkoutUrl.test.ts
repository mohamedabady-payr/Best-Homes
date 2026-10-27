import { describe, expect, it } from "vitest";
import { appendTenancyId, checkoutOrigin, rewriteCheckoutUrl } from "./checkoutUrl";

const LOGIN_URL = "https://stage.payr.com/thirdparty?token=abc&session_id=123";

describe("rewriteCheckoutUrl", () => {
  it("fixes /thirdparty and keeps the backend host when there is no override", () => {
    expect(rewriteCheckoutUrl(LOGIN_URL, "")).toBe(
      "https://stage.payr.com/third-party?token=abc&session_id=123"
    );
  });

  it("swaps protocol and host for a localhost checkout", () => {
    expect(rewriteCheckoutUrl(LOGIN_URL, "http://localhost:3000")).toBe(
      "http://localhost:3000/third-party?token=abc&session_id=123"
    );
  });

  it("leaves payment-link paths alone", () => {
    expect(
      rewriteCheckoutUrl("https://stage.payr.com/third-party/link/xyz?session_id=1", "http://localhost:3000")
    ).toBe("http://localhost:3000/third-party/link/xyz?session_id=1");
  });

  it("does not rewrite short links", () => {
    expect(rewriteCheckoutUrl("https://s.payr.com/abc123", "http://localhost:3000")).toBe(
      "https://s.payr.com/abc123"
    );
  });
});

describe("appendTenancyId", () => {
  it("adds tenancy_id", () => {
    expect(appendTenancyId("http://localhost:3000/third-party?token=a", "42")).toBe(
      "http://localhost:3000/third-party?token=a&tenancy_id=42"
    );
  });

  it("does nothing without an id", () => {
    expect(appendTenancyId(LOGIN_URL, null)).toBe(LOGIN_URL);
  });
});

describe("checkoutOrigin", () => {
  it("returns the origin or null", () => {
    expect(checkoutOrigin("http://localhost:3000/third-party?x=1")).toBe("http://localhost:3000");
    expect(checkoutOrigin("not a url")).toBeNull();
  });
});
