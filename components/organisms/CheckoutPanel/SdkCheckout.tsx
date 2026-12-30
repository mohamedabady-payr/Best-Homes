"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { Field } from "@/components/atoms/Field";
import type { EventKind } from "@/lib/events";
import { APPEARANCE_PRESETS, appearanceInitSnippet } from "@/lib/appearancePresets";
import { loadSdkFromFile, loadSdkFromUrl, type PayrSdk, type PayrSdkInitConfig } from "@/lib/payrSdk";

const DEFAULT_SDK_URL = "https://cdn.mypayr.co.uk/payr-sdk.js";
/** Path to the latest locally built single-file UMD bundle (run `pnpm build` in payr-sdk). */
const LATEST_BUILT_UMD_PATH = "../payr-sdk/dist/payr-sdk.umd.js";

export interface SdkCheckoutProps {
  /** User-scoped token from login (?token=). Null until a tenant is logged in. */
  authToken: string | null;
  /** Payr API base URL the SDK calls. */
  apiBaseUrl: string;
  /** Persisted SDK source URL. */
  sdkUrl: string;
  onSdkUrlChange: (value: string) => void;
  /** Bridge SDK activity into the console Event Log. */
  onSdkEvent: (kind: EventKind, title: string, detail?: unknown) => void;
}

type SdkStatus = "idle" | "loaded" | "initializing" | "ready" | "paying" | "error";

interface FeatureFlags {
  apms: boolean;
  recurring: boolean;
  applePay: boolean;
  googlePay: boolean;
}

const CONTAINER_ID = "payr-sdk-form";

export function SdkCheckout({
  authToken,
  apiBaseUrl,
  sdkUrl,
  onSdkUrlChange,
  onSdkEvent,
}: SdkCheckoutProps) {
  const sdkRef = useRef<PayrSdk | null>(null);
  const [status, setStatus] = useState<SdkStatus>("idle");
  const [uploadName, setUploadName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [amount, setAmount] = useState("10.00");
  const [isAmountEditable, setIsAmountEditable] = useState(false);
  const [features, setFeatures] = useState<FeatureFlags>({
    apms: false,
    recurring: false,
    applePay: false,
    googlePay: false,
  });
  const [presetKey, setPresetKey] = useState("classic");

  const disabled = !authToken;

  // Destroy the SDK instance when the component unmounts.
  useEffect(() => {
    return () => {
      try {
        sdkRef.current?.destroy();
      } catch {
        // ignore teardown errors
      }
    };
  }, []);

  const handleLoadUrl = async () => {
    const url = sdkUrl.trim();
    if (!url) return;
    setStatus("idle");
    onSdkEvent("info", `Loading SDK from URL (${url})`);
    try {
      sdkRef.current = await loadSdkFromUrl(url);
      setStatus("loaded");
      onSdkEvent("info", "SDK loaded from URL");
    } catch (error) {
      setStatus("error");
      onSdkEvent("error", "SDK load failed", error instanceof Error ? error.message : error);
    }
  };

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploadName(file.name);
    setStatus("idle");
    onSdkEvent("info", `Loading SDK from uploaded file (${file.name})`);
    try {
      sdkRef.current = await loadSdkFromFile(file);
      setStatus("loaded");
      onSdkEvent("info", "SDK loaded from uploaded file");
    } catch (error) {
      setStatus("error");
      onSdkEvent("error", "SDK upload load failed", error instanceof Error ? error.message : error);
    }
  };

  const runInit = async () => {
    const sdk = sdkRef.current;
    if (!sdk) {
      onSdkEvent("error", "Load the SDK before Init");
      return;
    }
    if (!authToken) {
      onSdkEvent("error", "Log in a tenant to get an auth token before Init");
      return;
    }

    setStatus("initializing");
    try {
      sdk.destroy();
    } catch {
      // first init: nothing to destroy
    }

    const parsedAmount = Number.parseFloat(amount);
    const pureAmount = Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : undefined;
    const preset = APPEARANCE_PRESETS[presetKey];

    const config: PayrSdkInitConfig = {
      apiBaseUrl,
      authToken,
      container: `#${CONTAINER_ID}`,
      debug: true,
      features,
      ...(preset?.appearance ? { appearance: preset.appearance } : {}),
      onSuccess: (result) => {
        setStatus("ready");
        onSdkEvent("message", "SDK payment success", result);
      },
      onError: (err) => {
        setStatus("error");
        onSdkEvent("error", "SDK payment error", err instanceof Error ? err.message : err);
      },
    };

    if (isAmountEditable) {
      config.isAmountEditable = true;
      if (pureAmount !== undefined) config.pure_amount = pureAmount;
    } else {
      config.pure_amount = pureAmount ?? 10;
    }

    onSdkEvent("request", "PAYR.init(...)", {
      apiBaseUrl,
      container: `#${CONTAINER_ID}`,
      features,
      isAmountEditable,
      pure_amount: config.pure_amount,
      appearancePreset: presetKey,
    });

    try {
      await sdk.init(config);
      setStatus("ready");
      onSdkEvent("response", `SDK initialized (${preset?.label ?? presetKey})`);
    } catch (error) {
      setStatus("error");
      onSdkEvent("error", "SDK init failed", error instanceof Error ? error.message : error);
    }
  };

  const runPay = async () => {
    const sdk = sdkRef.current;
    if (!sdk) return;
    setStatus("paying");
    onSdkEvent("request", "PAYR.pay()");
    try {
      await sdk.pay();
      setStatus("ready");
      onSdkEvent("response", "PAYR.pay() resolved");
    } catch (error) {
      setStatus("error");
      onSdkEvent("error", "SDK pay failed", error instanceof Error ? error.message : error);
    }
  };

  const runDestroy = () => {
    try {
      sdkRef.current?.destroy();
      setStatus(sdkRef.current ? "loaded" : "idle");
      onSdkEvent("info", "SDK destroyed");
    } catch (error) {
      onSdkEvent("error", "SDK destroy failed", error instanceof Error ? error.message : error);
    }
  };

  const toggleFeature = (key: keyof FeatureFlags) =>
    setFeatures((f) => ({ ...f, [key]: !f[key] }));

  const loaded = status !== "idle" && status !== "error" ? true : sdkRef.current !== null;

  return (
    <div className="space-y-3 rounded-lg border border-slate-200 p-3">
      <h3 className="text-sm font-semibold">Payr SDK</h3>
      {disabled && (
        <p className="text-xs text-slate-500">Log in a tenant to get an auth token for the SDK.</p>
      )}

      {/* SDK source */}
      <Field
        label="SDK URL"
        value={sdkUrl}
        onChange={(e) => onSdkUrlChange(e.target.value)}
        placeholder={DEFAULT_SDK_URL}
        hint="ESM (payr-sdk.js) or UMD (payr-sdk.umd.js). Overrides the fixed CDN."
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" disabled={!sdkUrl.trim()} onClick={handleLoadUrl}>
          Load from URL
        </Button>
        <Button variant="ghost" onClick={() => fileRef.current?.click()}>
          Upload UMD file
        </Button>
        {uploadName && <span className="text-xs text-slate-500">{uploadName}</span>}
        <input
          ref={fileRef}
          type="file"
          accept=".js,text/javascript"
          className="hidden"
          onChange={(e) => {
            void handleUpload(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      <p className="text-xs text-slate-500">
        Latest built UMD (recommended for upload):{" "}
        <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-slate-600">
          {LATEST_BUILT_UMD_PATH}
        </code>
      </p>
      <p className="text-xs text-slate-500">
        Status: <span className="font-mono">{status}</span>
      </p>

      {/* Amount + features */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Amount (£)"
          type="number"
          min="0.01"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          hint={isAmountEditable ? "Pre-fill for the SDK's amount input." : "Fixed amount (pure_amount)."}
        />
        <label className="flex items-center gap-2 pt-6 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={isAmountEditable}
            onChange={(e) => setIsAmountEditable(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          Editable amount
        </label>
      </div>

      <fieldset className="space-y-1">
        <legend className="text-xs font-medium text-slate-700">Features</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {([
            ["apms", "APMs"],
            ["recurring", "Recurring"],
            ["applePay", "Apple Pay"],
            ["googlePay", "Google Pay"],
          ] as [keyof FeatureFlags, string][]).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={features[key]}
                onChange={() => toggleFeature(key)}
                className="h-4 w-4 rounded border-slate-300"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {/* Appearance */}
      <label className="block text-sm">
        <span className="font-medium text-slate-700">Appearance preset</span>
        <select
          value={presetKey}
          onChange={(e) => setPresetKey(e.target.value)}
          className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          {Object.entries(APPEARANCE_PRESETS).map(([key, def]) => (
            <option key={key} value={key}>
              {def.label}
            </option>
          ))}
        </select>
      </label>
      <pre className="max-h-48 overflow-auto rounded bg-slate-50 p-2 font-mono text-xs text-slate-600">
        <code>{appearanceInitSnippet(presetKey)}</code>
      </pre>

      {/* Mount container */}
      <div id={CONTAINER_ID} className="min-h-[48px] rounded-lg border border-dashed border-slate-200 p-2" />

      {/* Actions */}
      <div className="flex flex-wrap gap-2">
        <Button disabled={disabled || !loaded} onClick={runInit}>
          Init
        </Button>
        <Button variant="outline" disabled={status !== "ready" && status !== "paying"} onClick={runPay}>
          Pay
        </Button>
        <Button variant="ghost" onClick={runDestroy}>
          Destroy
        </Button>
      </div>
    </div>
  );
}
