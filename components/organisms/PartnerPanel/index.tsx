"use client";

import { useState } from "react";
import { Button } from "@/components/atoms/Button";
import { Field } from "@/components/atoms/Field";
import { Panel } from "@/components/atoms/Panel";
import { type Partner, type Settings, newId } from "@/lib/storage";
import { cn } from "@/lib/utils";

const CHECKOUT_HOST_PRESETS = [
  { label: "As returned", value: "" },
  { label: "localhost:3000", value: "http://localhost:3000" },
  { label: "dev.payr.com", value: "https://dev.payr.com" },
];

export interface PartnerPanelProps {
  partners: Partner[];
  settings: Settings;
  onPartnersChange: (partners: Partner[]) => void;
  onSettingsChange: (patch: Partial<Settings>) => void;
}

const maskSecret = (secret: string) =>
  secret.length <= 8 ? "••••" : `${secret.slice(0, 4)}…${secret.slice(-4)}`;

export function PartnerPanel({
  partners,
  settings,
  onPartnersChange,
  onSettingsChange,
}: PartnerPanelProps) {
  const [label, setLabel] = useState("");
  const [secret, setSecret] = useState("");

  const addPartner = () => {
    if (!label.trim() || !secret.trim()) return;
    const partner: Partner = { id: newId(), label: label.trim(), secret: secret.trim() };
    onPartnersChange([...partners, partner]);
    onSettingsChange({ selectedPartnerId: partner.id });
    setLabel("");
    setSecret("");
  };

  const removePartner = (id: string) => {
    onPartnersChange(partners.filter((p) => p.id !== id));
    if (settings.selectedPartnerId === id) onSettingsChange({ selectedPartnerId: null });
  };

  return (
    <Panel
      step={1}
      title="Partner"
      description="Paste the partner's API secret (institution access token). Saved in this browser only."
    >
      {partners.length > 0 && (
        <ul className="space-y-2">
          {partners.map((partner) => {
            const selected = partner.id === settings.selectedPartnerId;
            return (
              <li
                key={partner.id}
                className={cn(
                  "flex items-center justify-between rounded-lg border px-3 py-2 text-sm",
                  selected ? "border-emerald-500 bg-emerald-50" : "border-slate-200"
                )}
              >
                <button
                  type="button"
                  className="flex flex-1 items-center gap-2 text-left"
                  onClick={() => onSettingsChange({ selectedPartnerId: partner.id })}
                >
                  <input type="radio" readOnly checked={selected} className="accent-emerald-600" />
                  <span className="font-medium">{partner.label}</span>
                  <span className="font-mono text-xs text-slate-500">{maskSecret(partner.secret)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => removePartner(partner.id)}
                  className="text-xs text-slate-500 hover:text-red-600"
                >
                  Remove
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
        <Field label="Partner name" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Colby River" />
        <Field
          label="Partner secret"
          type="password"
          autoComplete="off"
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          placeholder="Token used as Authorization: Token …"
        />
        <Button onClick={addPartner} disabled={!label.trim() || !secret.trim()}>
          Add partner
        </Button>
      </div>

      <details className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
        <summary className="cursor-pointer font-medium text-slate-700">Environment</summary>
        <div className="mt-3 space-y-3">
          <Field
            label="Payr API URL"
            value={settings.apiUrl}
            onChange={(e) => onSettingsChange({ apiUrl: e.target.value })}
            hint="Onboarding and user-login are sent here (through this app's server)."
          />
          <Field
            label="Checkout host override"
            value={settings.checkoutHost}
            onChange={(e) => onSettingsChange({ checkoutHost: e.target.value })}
            placeholder="Empty = use the URL the backend returns"
            hint="Opens the same token and session on another Payr frontend, for example your localhost."
          />
          <div className="flex flex-wrap gap-2">
            {CHECKOUT_HOST_PRESETS.map((preset) => (
              <Button
                key={preset.label}
                variant={settings.checkoutHost === preset.value ? "secondary" : "outline"}
                className="px-3 py-1.5 text-xs"
                onClick={() => onSettingsChange({ checkoutHost: preset.value })}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>
      </details>
    </Panel>
  );
}
