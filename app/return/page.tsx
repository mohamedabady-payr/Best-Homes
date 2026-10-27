"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Badge } from "@/components/atoms/Badge";
import { PageLayout } from "@/components/templates/PageLayout";
import { recordReturnHit } from "@/lib/storage";

/**
 * Partner return page: set this URL (`<this app>/return`) as the partner's
 * `return_url`. The new-tab checkout redirects here with `status` and `payment_id`.
 */
function ReturnDetails() {
  const searchParams = useSearchParams();
  const [params, setParams] = useState<Record<string, string> | null>(null);
  const recorded = useRef(false);

  useEffect(() => {
    if (recorded.current) return;
    recorded.current = true;
    const entries = Object.fromEntries(searchParams.entries());
    recordReturnHit(entries);
    setParams(entries);
  }, [searchParams]);

  if (!params) return null;
  const status = params.status ?? "unknown";
  const tone = status === "success" ? "success" : status === "unknown" ? "neutral" : "error";

  return (
    <div className="mx-auto max-w-lg space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-2">
        <h1 className="text-lg font-semibold">Returned from Payr</h1>
        <Badge tone={tone}>{status}</Badge>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {Object.entries(params).map(([key, value]) => (
          <div key={key} className="contents">
            <dt className="font-mono text-slate-500">{key}</dt>
            <dd className="break-all font-mono">{value}</dd>
          </div>
        ))}
        {Object.keys(params).length === 0 && <dd className="col-span-2 text-slate-500">No query parameters.</dd>}
      </dl>
      <p className="text-sm text-slate-500">This visit is also shown in the console&apos;s event log.</p>
      <Link href="/" className="text-sm font-medium text-emerald-700 hover:underline">
        Back to the console
      </Link>
    </div>
  );
}

export default function ReturnPage() {
  return (
    <PageLayout>
      <Suspense fallback={null}>
        <ReturnDetails />
      </Suspense>
    </PageLayout>
  );
}
