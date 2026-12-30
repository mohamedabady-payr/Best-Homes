"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/atoms/Badge";
import { Button } from "@/components/atoms/Button";
import { Panel } from "@/components/atoms/Panel";
import type { Partner, SavedTenant } from "@/lib/storage";
import type { PayrOnboardingPayload } from "@/types/payr";
import { cn } from "@/lib/utils";

export interface TenantPanelProps {
  tenants: SavedTenant[];
  partners: Partner[];
  selectedTenantId: string | null;
  selectedPartner: Partner | null;
  includeInstallments: boolean;
  busy: boolean;
  onGenerate: () => void;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onPayloadChange: (id: string, payload: PayrOnboardingPayload) => void;
  onIncludeInstallmentsChange: (value: boolean) => void;
  onOnboard: () => void;
  onLogin: () => void;
  onOnboardAndLogin: () => void;
}

export function TenantPanel(props: TenantPanelProps) {
  const { tenants, partners, selectedTenantId, selectedPartner, busy } = props;
  const selected = tenants.find((t) => t.id === selectedTenantId) ?? null;
  const [draft, setDraft] = useState("");
  const [draftError, setDraftError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(selected ? JSON.stringify(selected.payload, null, 2) : "");
    setDraftError(null);
  }, [selected]);

  const saveDraft = () => {
    if (!selected) return;
    try {
      props.onPayloadChange(selected.id, JSON.parse(draft) as PayrOnboardingPayload);
      setDraftError(null);
    } catch (error) {
      setDraftError(error instanceof Error ? error.message : "Invalid JSON");
    }
  };

  const partnerLabel = (id: string) => partners.find((p) => p.id === id)?.label ?? "Removed partner";
  const onboardedWithSelected = selected && selectedPartner ? selected.partners[selectedPartner.id] : null;
  const canAct = Boolean(selected && selectedPartner) && !busy;

  return (
    <Panel
      step={2}
      title="Tenant"
      description="Generate a new Payr user, or pick a saved one to onboard with another partner."
    >
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={props.onGenerate}>Generate new tenant</Button>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="accent-emerald-600"
            checked={props.includeInstallments}
            onChange={(e) => props.onIncludeInstallmentsChange(e.target.checked)}
          />
          Send installments with onboarding
        </label>
      </div>
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
        Keep this on to test recurring payments: the SDK only shows the Recurring toggle when the
        user has a payment schedule (installments). Generated tenancies start next month, so the
        first due date is in the future (required for Apple Pay recurring).
      </p>

      {tenants.length > 0 && (
        <ul className="max-h-48 space-y-2 overflow-y-auto">
          {[...tenants].reverse().map((tenant) => {
            const isSelected = tenant.id === selectedTenantId;
            const linked = Object.keys(tenant.partners);
            return (
              <li
                key={tenant.id}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm",
                  isSelected ? "border-emerald-500 bg-emerald-50" : "border-slate-200"
                )}
              >
                <button
                  type="button"
                  className="flex flex-1 flex-wrap items-center gap-2 text-left"
                  onClick={() => props.onSelect(tenant.id)}
                >
                  <span className="font-medium">
                    {tenant.payload.first_name} {tenant.payload.last_name}
                  </span>
                  <span className="font-mono text-xs text-slate-500">{tenant.payload.email}</span>
                  {linked.length === 0 && <Badge>Not onboarded</Badge>}
                  {linked.map((id) => (
                    <Badge key={id} tone="success">
                      {partnerLabel(id)}
                    </Badge>
                  ))}
                </button>
                <button
                  type="button"
                  onClick={() => props.onRemove(tenant.id)}
                  className="text-xs text-slate-500 hover:text-red-600"
                >
                  Remove
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {selected && (
        <details className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
          <summary className="cursor-pointer font-medium text-slate-700">Onboarding payload (editable)</summary>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            spellCheck={false}
            className="mt-3 h-64 w-full rounded-lg border border-slate-300 p-2 font-mono text-xs"
          />
          {draftError && <p className="text-xs text-red-600">{draftError}</p>}
          <Button variant="outline" className="mt-2 px-3 py-1.5 text-xs" onClick={saveDraft}>
            Save payload
          </Button>
        </details>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={props.onOnboardAndLogin} disabled={!canAct}>
          Onboard + Login
        </Button>
        <Button variant="outline" onClick={props.onOnboard} disabled={!canAct}>
          Onboard only
        </Button>
        <Button variant="outline" onClick={props.onLogin} disabled={!canAct}>
          Login only
        </Button>
        {!selectedPartner && <span className="text-xs text-amber-700">Select a partner first.</span>}
        {selectedPartner && !selected && <span className="text-xs text-amber-700">Generate or select a tenant.</span>}
        {onboardedWithSelected && (
          <span className="text-xs text-slate-500">
            Already onboarded with {selectedPartner?.label}
            {onboardedWithSelected.tenancyId ? ` (tenancy ${onboardedWithSelected.tenancyId})` : ""}. Login only is enough.
          </span>
        )}
      </div>
    </Panel>
  );
}
