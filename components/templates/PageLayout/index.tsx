import Link from "next/link";

export interface PageLayoutProps {
  children: React.ReactNode;
  actions?: React.ReactNode;
}

export function PageLayout({ children, actions }: PageLayoutProps) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link href="/" className="text-lg font-bold">
            Best Homes <span className="font-normal text-slate-500">partner test console</span>
          </Link>
          <div className="flex items-center gap-2">{actions}</div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
