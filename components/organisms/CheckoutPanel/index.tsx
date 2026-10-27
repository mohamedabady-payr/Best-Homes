"use client";

import { useState } from "react";
import { Button } from "@/components/atoms/Button";
import { Field } from "@/components/atoms/Field";
import { Panel } from "@/components/atoms/Panel";

export type OpenMode = "iframe" | "tab";

export interface CheckoutPanelProps {
  /** Session checkout URL from the last login, with host override and tenancy applied. */
  sessionUrl: string | null;
  tenancyId: string;
  onTenancyIdChange: (value: string) => void;
  onOpen: (url: string, mode: OpenMode, source: "session" | "payment_link") => void;
  /** Applies the host override to a pasted link; throws for invalid URLs. */
  resolvePaymentLink: (url: string) => string;
}

export function CheckoutPanel({
  sessionUrl,
  tenancyId,
  onTenancyIdChange,
  onOpen,
  resolvePaymentLink,
}: CheckoutPanelProps) {
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);

  const openLink = (mode: OpenMode) => {
    try {
      onOpen(resolvePaymentLink(link.trim()), mode, "payment_link");
      setLinkError(null);
    } catch {
      setLinkError("Paste a full URL, for example https://…/third-party/link/…");
    }
  };

  return (
    <Panel
      step={3}
      title="Checkout"
      description="How the partner opens Payr. Steps, branding and methods come from the partner configuration on the backend."
    >
      <div className="space-y-3 rounded-lg border border-slate-200 p-3">
        <h3 className="text-sm font-semibold">Session (from login)</h3>
        <Field
          label="tenancy_id"
          value={tenancyId}
          onChange={(e) => onTenancyIdChange(e.target.value)}
          hint="Taken from the onboarding response when available. Leave empty to let Payr pick."
        />
        {sessionUrl ? (
          <p className="break-all rounded bg-slate-50 p-2 font-mono text-xs text-slate-600">{sessionUrl}</p>
        ) : (
          <p className="text-xs text-slate-500">Log in a tenant to get a checkout URL.</p>
        )}
        <div className="flex gap-2">
          <Button disabled={!sessionUrl} onClick={() => sessionUrl && onOpen(sessionUrl, "iframe", "session")}>
            Open in iframe
          </Button>
          <Button
            variant="outline"
            disabled={!sessionUrl}
            onClick={() => sessionUrl && onOpen(sessionUrl, "tab", "session")}
          >
            Open in new tab
          </Button>
        </div>
      </div>

      <div className="space-y-3 rounded-lg border border-slate-200 p-3">
        <h3 className="text-sm font-semibold">Payment link</h3>
        <Field
          label="Link from the partner portal"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="https://…"
          hint="Generate it from an invoice in the partner portal. Short links are opened as they are."
        />
        {linkError && <p className="text-xs text-red-600">{linkError}</p>}
        <div className="flex gap-2">
          <Button variant="outline" disabled={!link.trim()} onClick={() => openLink("tab")}>
            Open in new tab
          </Button>
          <Button variant="outline" disabled={!link.trim()} onClick={() => openLink("iframe")}>
            Open in iframe
          </Button>
        </div>
      </div>
    </Panel>
  );
}
