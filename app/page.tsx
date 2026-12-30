"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { CheckoutPanel, type OpenMode } from "@/components/organisms/CheckoutPanel";
import { EventLog } from "@/components/organisms/EventLog";
import { PartnerPanel } from "@/components/organisms/PartnerPanel";
import { type PayrMessage, PayrModal } from "@/components/organisms/PayrModal";
import { TenantPanel } from "@/components/organisms/TenantPanel";
import { PageLayout } from "@/components/templates/PageLayout";
import { appendTenancyId, checkoutOrigin, rewriteCheckoutUrl } from "@/lib/checkoutUrl";
import { type ConsoleEvent, type EventKind, createEvent } from "@/lib/events";
import { buildOnboardingPayload, generateTenant, tenancyIdFromOnboarding } from "@/lib/payload";
import { callPayr } from "@/lib/payrProxy";
import {
  type ConsoleData,
  type Settings,
  exportConsoleData,
  newId,
  parseConsoleData,
  readReturnHits,
  RETURN_HITS_KEY,
} from "@/lib/storage";
import { useConsoleData } from "@/lib/useConsoleData";

const isOk = (status: number) => status >= 200 && status < 300;

export default function ConsolePage() {
  const { data, setData, update } = useConsoleData();
  const [events, setEvents] = useState<ConsoleEvent[]>([]);
  const [busy, setBusy] = useState(false);
  const [loginUrl, setLoginUrl] = useState<string | null>(null);
  const [tenancyId, setTenancyId] = useState("");
  const [iframeSrc, setIframeSrc] = useState<string | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const log = useCallback((kind: EventKind, title: string, detail?: unknown) => {
    setEvents((current) => [...current, createEvent(kind, title, detail)]);
  }, []);

  const settings = data?.settings;
  const partner = data?.partners.find((p) => p.id === settings?.selectedPartnerId) ?? null;
  const tenant = data?.tenants.find((t) => t.id === settings?.selectedTenantId) ?? null;

  useEffect(() => {
    const link = tenant && partner ? tenant.partners[partner.id] : null;
    setTenancyId(link?.tenancyId ?? "");
    setLoginUrl(null);
  }, [tenant?.id, partner?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let seen = readReturnHits().length;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== RETURN_HITS_KEY) return;
      const hits = readReturnHits();
      hits.slice(seen).forEach((hit) => log("return", `Return URL hit: ${hit.params.status ?? "no status"}`, hit));
      seen = hits.length;
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [log]);

  const sessionUrl = useMemo(() => {
    if (!loginUrl || !settings) return null;
    try {
      return appendTenancyId(rewriteCheckoutUrl(loginUrl, settings.checkoutHost), tenancyId.trim());
    } catch {
      return null;
    }
  }, [loginUrl, settings, tenancyId]);

  // The SDK's authToken is the `?token=` param embedded in the login URL.
  const authToken = useMemo(() => {
    if (!loginUrl) return null;
    try {
      return new URL(loginUrl).searchParams.get("token");
    } catch {
      return null;
    }
  }, [loginUrl]);

  const patchSettings = (patch: Partial<Settings>) =>
    update((current) => ({ ...current, settings: { ...current.settings, ...patch } }));

  const generate = () => {
    const id = newId();
    update((current) => ({
      ...current,
      tenants: [...current.tenants, { id, createdAt: new Date().toISOString(), payload: generateTenant(), partners: {} }],
      settings: { ...current.settings, selectedTenantId: id },
    }));
    log("info", "Generated a new tenant");
  };

  const onboard = async (): Promise<boolean> => {
    if (!data || !partner || !tenant) return false;
    const body = buildOnboardingPayload(tenant.payload, { includeInstallments: data.settings.includeInstallments });
    log("request", `POST /thirdparty/onboarding/ as ${partner.label}`, body);
    const result = await callPayr({ apiUrl: data.settings.apiUrl, secret: partner.secret, path: "onboarding", body });
    if (!isOk(result.status)) {
      log("error", `Onboarding failed (${result.status})`, result);
      return false;
    }
    const newTenancyId = tenancyIdFromOnboarding(result.body);
    log("response", `Onboarded with ${partner.label} (${result.status})`, result);
    update((current) => ({
      ...current,
      tenants: current.tenants.map((t) =>
        t.id === tenant.id
          ? { ...t, partners: { ...t.partners, [partner.id]: { onboardedAt: new Date().toISOString(), tenancyId: newTenancyId } } }
          : t
      ),
    }));
    if (newTenancyId) setTenancyId(newTenancyId);
    return true;
  };

  const login = async (): Promise<boolean> => {
    if (!data || !partner || !tenant) return false;
    const body = { email: tenant.payload.email };
    log("request", `POST /thirdparty/user-login/ as ${partner.label}`, body);
    const result = await callPayr({ apiUrl: data.settings.apiUrl, secret: partner.secret, path: "user-login", body });
    const url = (result.body as { url?: unknown } | null)?.url;
    if (!isOk(result.status) || typeof url !== "string") {
      log("error", `Login failed (${result.status})`, result);
      return false;
    }
    log("response", "Checkout session created", result);
    setLoginUrl(url);
    return true;
  };

  const run = async (task: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await task();
    } catch (error) {
      log("error", "Unexpected error", error instanceof Error ? error.message : error);
    } finally {
      setBusy(false);
    }
  };

  const openCheckout = (url: string, mode: OpenMode, source: "session" | "payment_link") => {
    log("info", `Opened ${source === "session" ? "session" : "payment link"} in ${mode === "iframe" ? "an iframe" : "a new tab"}`, url);
    if (mode === "iframe") setIframeSrc(url);
    else window.open(url, "_blank", "noopener");
  };

  const onMessage = useCallback(
    (message: PayrMessage) =>
      log("message", message.trusted ? "Message from checkout" : `Ignored message from ${message.origin}`, message),
    [log]
  );
  const onPaymentComplete = useCallback(
    (isSuccess: boolean) => log("message", `Payment complete: ${isSuccess ? "success" : "failed"}`),
    [log]
  );
  const closeModal = useCallback(() => setIframeSrc(null), []);

  const exportData = () => {
    if (!data) return;
    const blob = new Blob([exportConsoleData(data)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "best-homes-console.json";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const importData = async (file: File | undefined) => {
    if (!file) return;
    try {
      const imported: ConsoleData = parseConsoleData(await file.text());
      setData(imported);
      log("info", `Imported ${imported.partners.length} partners and ${imported.tenants.length} tenants`);
    } catch (error) {
      log("error", "Import failed", error instanceof Error ? error.message : error);
    }
  };

  if (!data || !settings) {
    return <PageLayout>Loading…</PageLayout>;
  }

  return (
    <PageLayout
      actions={
        <>
          <Button variant="ghost" className="px-3 py-1.5 text-xs" onClick={exportData}>
            Export
          </Button>
          <Button variant="ghost" className="px-3 py-1.5 text-xs" onClick={() => importRef.current?.click()}>
            Import
          </Button>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              void importData(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-6">
          <PartnerPanel
            partners={data.partners}
            settings={settings}
            onPartnersChange={(partners) => update((current) => ({ ...current, partners }))}
            onSettingsChange={patchSettings}
          />
          <TenantPanel
            tenants={data.tenants}
            partners={data.partners}
            selectedTenantId={settings.selectedTenantId}
            selectedPartner={partner}
            includeInstallments={settings.includeInstallments}
            busy={busy}
            onGenerate={generate}
            onSelect={(id) => patchSettings({ selectedTenantId: id })}
            onRemove={(id) =>
              update((current) => ({
                ...current,
                tenants: current.tenants.filter((t) => t.id !== id),
                settings: {
                  ...current.settings,
                  selectedTenantId: current.settings.selectedTenantId === id ? null : current.settings.selectedTenantId,
                },
              }))
            }
            onPayloadChange={(id, payload) =>
              update((current) => ({
                ...current,
                tenants: current.tenants.map((t) => (t.id === id ? { ...t, payload } : t)),
              }))
            }
            onIncludeInstallmentsChange={(includeInstallments) => patchSettings({ includeInstallments })}
            onOnboard={() => run(onboard)}
            onLogin={() => run(login)}
            onOnboardAndLogin={() => run(async () => (await onboard()) && login())}
          />
          <CheckoutPanel
            sessionUrl={sessionUrl}
            tenancyId={tenancyId}
            onTenancyIdChange={setTenancyId}
            onOpen={openCheckout}
            resolvePaymentLink={(url) => rewriteCheckoutUrl(url, settings.checkoutHost)}
            authToken={authToken}
            apiBaseUrl={settings.apiUrl}
            sdkUrl={settings.sdkUrl}
            onSdkUrlChange={(sdkUrl) => patchSettings({ sdkUrl })}
            onSdkEvent={log}
          />
        </div>
        <div className="lg:sticky lg:top-6 lg:h-[calc(100vh-7rem)]">
          <EventLog events={events} onClear={() => setEvents([])} />
        </div>
      </div>

      <PayrModal
        isOpen={iframeSrc !== null}
        iframeSrc={iframeSrc ?? ""}
        allowedOrigin={iframeSrc ? checkoutOrigin(iframeSrc) : null}
        onClose={closeModal}
        onMessage={onMessage}
        onPaymentComplete={onPaymentComplete}
      />
    </PageLayout>
  );
}
