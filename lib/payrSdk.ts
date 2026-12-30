/**
 * Dynamic loader for the Payr JS SDK.
 *
 * The SDK ships two builds:
 * - ESM `payr-sdk.js`: code-split, loads sibling `chunks/*.js` via relative URLs.
 *   Loaded with a dynamic `import()` the bundler is told to ignore so the URL is
 *   fetched at runtime (mirrors the SDK demo's loadPayrSdk).
 * - UMD `payr-sdk.umd.js`: a single self-contained file exposing `window.PAYR`.
 *   Loaded by injecting a classic <script>. Safe to load from an uploaded
 *   `blob:` URL because it has no sibling chunks.
 *
 * This lets the console test the SDK from any source (a pasted URL or an
 * uploaded UMD file) instead of being tied to the fixed CDN URL.
 */

/** Minimal surface of the SDK we use. Mirrors dist/payr-sdk.d.ts init/pay/destroy. */
export interface PayrSdkInitConfig {
  apiBaseUrl: string;
  authToken: string;
  container: string | HTMLElement;
  debug?: boolean;
  environment?: string;
  features?: {
    apms?: boolean;
    applePay?: boolean;
    googlePay?: boolean;
    recurring?: boolean;
  };
  appearance?: unknown;
  isAmountEditable?: boolean;
  pure_amount?: number;
  reference?: string;
  extraDetails?: Record<string, unknown>;
  onSuccess?: (result: unknown) => void;
  onError?: (error: Error) => void;
}

export interface PayrSdk {
  init: (config: PayrSdkInitConfig) => Promise<void>;
  pay: () => Promise<void>;
  destroy: () => void;
}

export type SdkKind = "esm" | "umd";

/** Guess the build type from the URL/filename; `.umd.js` means the UMD build. */
export function detectSdkKind(source: string): SdkKind {
  return /\.umd\.js(\?|#|$)/i.test(source) ? "umd" : "esm";
}

function pickPayr(mod: unknown): PayrSdk {
  const m = mod as { PAYR?: PayrSdk; default?: PayrSdk } | undefined;
  const payr = m?.PAYR ?? m?.default ?? (m as PayrSdk | undefined);
  if (!payr || typeof payr.init !== "function") {
    throw new Error("Loaded module does not expose a Payr SDK (missing PAYR.init)");
  }
  return payr;
}

/** Load the ESM entry via a runtime dynamic import (bundler-ignored). */
async function loadEsm(url: string): Promise<PayrSdk> {
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore — URL import intentionally bypasses bundler resolution
  const mod = await import(/* webpackIgnore: true */ /* @vite-ignore */ url);
  return pickPayr(mod);
}

/** Inject a classic <script> for a UMD build and resolve `window.PAYR`. */
function loadUmdScript(src: string, revoke?: () => void): Promise<PayrSdk> {
  return new Promise<PayrSdk>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.dataset.payrSdk = "true";
    script.onload = () => {
      revoke?.();
      const payr = (window as unknown as { PAYR?: PayrSdk }).PAYR;
      if (payr && typeof payr.init === "function") {
        resolve(payr);
      } else {
        reject(new Error("UMD script loaded but window.PAYR is not available"));
      }
    };
    script.onerror = () => {
      revoke?.();
      reject(new Error(`Failed to load SDK script from ${src}`));
    };
    document.head.appendChild(script);
  });
}

/** Load the SDK from a pasted URL (ESM or UMD, auto-detected unless `kind` given). */
export async function loadSdkFromUrl(url: string, kind?: SdkKind): Promise<PayrSdk> {
  const resolved = kind ?? detectSdkKind(url);
  if (resolved === "umd") return loadUmdScript(url);
  return loadEsm(url);
}

/**
 * Load the SDK from an uploaded file. Only the single-file UMD build works here,
 * since a blob URL cannot resolve the ESM build's relative `chunks/*.js`.
 */
export async function loadSdkFromFile(file: File): Promise<PayrSdk> {
  const blobUrl = URL.createObjectURL(file);
  try {
    return await loadUmdScript(blobUrl, () => URL.revokeObjectURL(blobUrl));
  } catch (error) {
    URL.revokeObjectURL(blobUrl);
    throw error;
  }
}
