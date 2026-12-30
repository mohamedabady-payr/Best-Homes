import type { PayrOnboardingPayload } from "@/types/payr";

export interface Partner {
  id: string;
  label: string;
  secret: string;
}

export interface TenantPartnerLink {
  onboardedAt: string;
  tenancyId: string | null;
}

export interface SavedTenant {
  id: string;
  createdAt: string;
  payload: PayrOnboardingPayload;
  /** Keyed by partner id: which partners this tenant was onboarded with. */
  partners: Record<string, TenantPartnerLink>;
}

export interface Settings {
  apiUrl: string;
  /** Empty means "use the host the backend returned". */
  checkoutHost: string;
  selectedPartnerId: string | null;
  selectedTenantId: string | null;
  includeInstallments: boolean;
  /** Last SDK source URL used in the Checkout step's Payr SDK option. */
  sdkUrl: string;
}

export interface ReturnHit {
  at: string;
  params: Record<string, string>;
}

export interface ConsoleData {
  partners: Partner[];
  tenants: SavedTenant[];
  settings: Settings;
}

export const DEFAULT_API_URL =
  process.env.NEXT_PUBLIC_DEFAULT_API_URL || "https://stage-api.payr.com";

export const DEFAULT_SETTINGS: Settings = {
  apiUrl: DEFAULT_API_URL,
  checkoutHost: "",
  selectedPartnerId: null,
  selectedTenantId: null,
  includeInstallments: false,
  sdkUrl: "https://cdn.mypayr.co.uk/payr-sdk.js",
};

const KEYS = {
  partners: "bh.partners",
  tenants: "bh.tenants",
  settings: "bh.settings",
  returnHits: "bh.returnHits",
} as const;

export const RETURN_HITS_KEY = KEYS.returnHits;

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function loadConsoleData(): ConsoleData {
  return {
    partners: read<Partner[]>(KEYS.partners, []),
    tenants: read<SavedTenant[]>(KEYS.tenants, []),
    settings: { ...DEFAULT_SETTINGS, ...read<Partial<Settings>>(KEYS.settings, {}) },
  };
}

export function saveConsoleData(data: ConsoleData): void {
  write(KEYS.partners, data.partners);
  write(KEYS.tenants, data.tenants);
  write(KEYS.settings, data.settings);
}

/** JSON export of partners, tenants and settings (includes secrets: share with care). */
export function exportConsoleData(data: ConsoleData): string {
  return JSON.stringify(data, null, 2);
}

export function parseConsoleData(json: string): ConsoleData {
  const parsed = JSON.parse(json) as Partial<ConsoleData>;
  if (!Array.isArray(parsed.partners) || !Array.isArray(parsed.tenants)) {
    throw new Error("Expected { partners: [], tenants: [], settings: {} }");
  }
  return {
    partners: parsed.partners,
    tenants: parsed.tenants,
    settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
  };
}

export function readReturnHits(): ReturnHit[] {
  return read<ReturnHit[]>(KEYS.returnHits, []);
}

export function recordReturnHit(params: Record<string, string>): ReturnHit {
  const hit = { at: new Date().toISOString(), params };
  write(KEYS.returnHits, [...readReturnHits(), hit].slice(-50));
  return hit;
}

export function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}
