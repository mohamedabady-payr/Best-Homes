import type { PayrInstallment, PayrOnboardingPayload } from "@/types/payr";
import { generateInstallments } from "./generateInstallments";
import { formatAmountsInPayload, formatAmountToTwoDecimals } from "./utils";

const FIRST_NAMES = ["Amira", "Ben", "Chloe", "Daniel", "Elif", "Farah", "George", "Hana"];
const LAST_NAMES = ["Hassan", "Smith", "Taylor", "Khan", "Brown", "Wilson", "Ahmed", "Evans"];
const CITIES = ["London", "Manchester", "Birmingham", "Leeds", "Bristol", "Edinburgh"];
const STREETS = ["High Street", "Church Road", "Park Lane", "Victoria Road", "Station Road"];
const POST_CODES = ["SW1 1AA", "M1 1AE", "B1 1AA", "LS1 1AB", "E1 6AN", "EC1A 1BB"];

const pick = <T>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];
const randomDigits = (length: number) =>
  String(Math.floor(Math.random() * 10 ** length)).padStart(length, "0");
const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/**
 * A new tenant with every field any partner onboarding service may require
 * (some need `user_id`, some `agent_id`), so one payload works for all partners.
 * The email is unique per call, so each click is a brand-new Payr user.
 */
export function generateTenant(now: Date = new Date()): PayrOnboardingPayload {
  const firstName = pick(FIRST_NAMES);
  const lastName = pick(LAST_NAMES);
  // Start on the 1st of NEXT month so the first installment due date is in the
  // future. Apple Pay rejects recurring payments whose next payment date has
  // already passed, which happened when the tenancy started this month.
  const start = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const end = new Date(start.getFullYear() + 1, start.getMonth(), 0);

  return {
    user_id: Number(`9${randomDigits(11)}`),
    agent_id: Number(`8${randomDigits(11)}`),
    email: `bh+${now.getTime()}@test.payr.com`,
    first_name: firstName,
    last_name: lastName,
    phone_number: `+447700${randomDigits(6)}`,
    date_of_birth: `199${Math.floor(Math.random() * 10)}-0${1 + Math.floor(Math.random() * 9)}-15`,
    tenant: [
      {
        post_code: pick(POST_CODES),
        address_1: `${1 + Math.floor(Math.random() * 300)} ${pick(STREETS)}`,
        city: pick(CITIES),
        country: "United Kingdom",
        is_primary: true,
        start_rent_date: isoDate(start),
        end_rent_date: isoDate(end),
        rent_due_day: 1,
        amount: formatAmountToTwoDecimals(500 + Math.floor(Math.random() * 500)),
        frequency: "every_1_month",
        is_active: true,
        payment_reference: `BH${randomDigits(6)}`,
        recipient_bank_sort_code: `${randomDigits(2)}-${randomDigits(2)}-${randomDigits(2)}`,
        recipient_bank_account_number: randomDigits(8),
        recipient_bank_account_name: "Best Homes Ltd",
        agreement: "https://pdfobject.com/pdf/sample.pdf",
      },
    ],
    kyc: { photo: null, pii_front: null, pii_back: null, status: "" },
  };
}

/** Installments derived from the first tenancy, with amounts in pence as Payr expects. */
export function buildInstallments(payload: PayrOnboardingPayload): PayrInstallment[] {
  return generateInstallments(payload.tenant[0]).installments.map((item) => ({
    installment_number: item.installment_number,
    due_date: item.due_date,
    amount: Math.round(parseFloat(item.amount) * 100),
  }));
}

/** The body sent to `POST /thirdparty/onboarding/`. */
export function buildOnboardingPayload(
  payload: PayrOnboardingPayload,
  options: { includeInstallments: boolean }
): PayrOnboardingPayload {
  const rest: PayrOnboardingPayload = { ...payload, tenant: payload.tenant ?? [] };
  delete rest.installments;
  const normalized = formatAmountsInPayload(rest);
  return options.includeInstallments
    ? { ...normalized, installments: buildInstallments(payload) }
    : normalized;
}

/** Primary tenancy id from an onboarding response (`data[0].tenancies[]`), if present. */
export function tenancyIdFromOnboarding(body: unknown): string | null {
  const entries = (body as { data?: unknown })?.data;
  const first = Array.isArray(entries) ? entries[0] : null;
  const tenancies = (first as { tenancies?: unknown })?.tenancies;
  if (!Array.isArray(tenancies) || tenancies.length === 0) return null;
  const primary =
    tenancies.find((t) => (t as { is_primary?: boolean })?.is_primary) ?? tenancies[0];
  const id = (primary as { id?: unknown })?.id;
  return id === undefined || id === null ? null : String(id);
}
