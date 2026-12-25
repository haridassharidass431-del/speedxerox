import { AlertCircle, Database, Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';

export function LoadingSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-slate-500">
      <Loader2 className="h-7 w-7 animate-spin text-royal-700" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-royal-200 bg-white px-6 py-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-royal-50 text-royal-700">
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-bold text-navy-900">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function BackendNotConnectedBanner() {
  return (
    <div className="rounded-2xl border border-gold-400/70 bg-gold-100/80 px-4 py-3 text-sm text-navy-900">
      <div className="flex items-start gap-3">
        <Database className="mt-0.5 h-5 w-5 shrink-0 text-gold-700" />
        <div>
          <p className="font-bold">Google Sheets Backend Not Connected Yet</p>
          <p className="mt-0.5 text-xs leading-relaxed text-navy-800">
            This portal is running without fake customer data. To enable live member lookup,
            leaderboard, offers, and admin authentication, deploy{' '}
            <code className="rounded bg-white/80 px-1 py-0.5 font-mono text-[11px]">
              apps-script/Code.gs
            </code>{' '}
            and set{' '}
            <code className="rounded bg-white/80 px-1 py-0.5 font-mono text-[11px]">
              VITE_GAS_API_URL
            </code>{' '}
            in your environment variables. See{' '}
            <code className="rounded bg-white/80 px-1 py-0.5 font-mono text-[11px]">
              GOOGLE_SHEETS_SETUP.md
            </code>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
