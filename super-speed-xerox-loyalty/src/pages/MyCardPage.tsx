import {
  ArrowDownRight,
  ArrowUpRight,
  CreditCard,
  History,
  Lock,
  Search,
  UserX,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { DigitalLoyaltyCard } from '../components/DigitalLoyaltyCard';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/FeedbackStates';
import { isBackendConfigured, loyaltyApi } from '../services/api';
import type { MemberLookupResult } from '../types/loyalty';
import {
  formatDateTime,
  formatPoints,
  getTransactionMeta,
  isCreditTransaction,
} from '../utils/format';

export function MyCardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('id') || '';

  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<MemberLookupResult | null>(null);

  const performLookup = useCallback(async (searchValue: string) => {
    const trimmed = searchValue.trim();
    if (!trimmed) {
      setError('Please enter your Membership ID or registered 10-digit mobile number.');
      return;
    }

    if (!isBackendConfigured()) {
      setError(
        'The Google Sheets backend is not connected yet. Set VITE_GAS_API_URL to look up live loyalty cards.'
      );
      setSearched(true);
      setResult(null);
      return;
    }

    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const data = await loyaltyApi.lookupMember(trimmed);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : 'Unable to look up membership card.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      void performLookup(initialQuery);
    }
  }, [initialQuery, performLookup]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setError('Please enter your Membership ID or registered mobile number.');
      return;
    }
    setSearchParams({ id: trimmed });
    void performLookup(trimmed);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-royal-700">
          Member Self-Service (Read-Only)
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">
          My Loyalty Card
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
          Search using your Membership ID (e.g., <span className="font-mono font-semibold">SSX-2026-0001</span>)
          or your registered 10-digit mobile number.
        </p>
      </div>

      {/* Search Form */}
      <form
        onSubmit={handleSubmit}
        className="mx-auto flex max-w-2xl flex-col gap-3 rounded-3xl border border-royal-100 bg-white p-3 shadow-card sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Membership ID or Mobile Number"
            aria-label="Membership ID or Mobile Number"
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm font-medium text-navy-900 placeholder:text-slate-400 focus:border-royal-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-royal-200"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-royal-900 px-6 py-3 text-sm font-bold text-gold-300 shadow-sm transition hover:bg-navy-900 disabled:opacity-60"
        >
          <CreditCard className="h-4 w-4" />
          {loading ? 'Searching...' : 'View My Card'}
        </button>
      </form>

      {error && <ErrorBanner message={error} onRetry={() => performLookup(query)} />}

      {loading && <LoadingSpinner label="Fetching your loyalty card securely..." />}

      {/* Initial Empty Prompt */}
      {!loading && !searched && !result && (
        <EmptyState
          icon={<CreditCard className="h-7 w-7" />}
          title="Look Up Your Digital Membership Card"
          description="Enter your Membership ID or registered mobile number above to view your QR card, membership tier, live points balance, and transaction history."
        />
      )}

      {/* Not Found State */}
      {!loading && searched && !error && !result && (
        <EmptyState
          icon={<UserX className="h-7 w-7" />}
          title="Membership Card Not Found"
          description="We could not find a loyalty card matching that Membership ID or mobile number. Double-check the details or contact SUPER SPEED XEROX to register."
          action={
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-gold-300 hover:bg-royal-900"
            >
              Contact Store
            </Link>
          }
        />
      )}

      {/* Member Card & History */}
      {!loading && result && (
        <div className="space-y-8">
          <DigitalLoyaltyCard member={result.member} />

          {/* Summary Strip */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-royal-100 bg-white p-5 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Available Balance
              </p>
              <p className="mt-1 text-3xl font-extrabold text-royal-900">
                {formatPoints(result.member.TotalPoints)}
                <span className="ml-1 text-sm font-semibold text-gold-600">PTS</span>
              </p>
            </div>
            <div className="rounded-2xl border border-royal-100 bg-white p-5 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Category
              </p>
              <p className="mt-1 text-2xl font-extrabold text-navy-900">
                {result.member.Category}
              </p>
            </div>
            <div className="rounded-2xl border border-royal-100 bg-white p-5 shadow-card">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Transactions
              </p>
              <p className="mt-1 text-2xl font-extrabold text-navy-900">
                {result.history.length}
              </p>
            </div>
          </div>

          {/* Read-only notice */}
          <div className="flex items-center gap-2.5 rounded-2xl border border-royal-100 bg-royal-50 px-4 py-3 text-xs text-royal-900">
            <Lock className="h-4 w-4 shrink-0 text-royal-700" />
            <span>
              This is a read-only view for your safety. Private contact details are never
              displayed on public lookups. Only authorized store admins can modify points.
            </span>
          </div>

          {/* Points History */}
          <div className="rounded-3xl border border-royal-100 bg-white shadow-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-royal-100 px-6 py-4">
              <div className="flex items-center gap-2">
                <History className="h-5 w-5 text-royal-700" />
                <h2 className="text-lg font-bold text-navy-900">Points History</h2>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                {result.history.length} record{result.history.length === 1 ? '' : 's'}
              </span>
            </div>

            {result.history.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-500">
                No points transactions recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-6 py-3">Date & Time</th>
                      <th className="px-6 py-3">Type</th>
                      <th className="px-6 py-3">Description</th>
                      <th className="px-6 py-3 text-right">Points</th>
                      <th className="px-6 py-3 text-right">Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.history.map((tx) => {
                      const meta = getTransactionMeta(tx.TransactionType);
                      const isCredit = isCreditTransaction(tx.TransactionType);
                      return (
                        <tr key={tx.TransactionID} className="hover:bg-royal-50/40">
                          <td className="whitespace-nowrap px-6 py-3.5 text-xs text-slate-600">
                            {formatDateTime(tx.CreatedAt)}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                            >
                              {isCredit ? (
                                <ArrowUpRight className="h-3 w-3" />
                              ) : (
                                <ArrowDownRight className="h-3 w-3" />
                              )}
                              {meta.label}
                            </span>
                          </td>
                          <td className="px-6 py-3.5 text-slate-700">{tx.Description}</td>
                          <td
                            className={`whitespace-nowrap px-6 py-3.5 text-right font-bold ${
                              isCredit ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {meta.sign}
                            {formatPoints(tx.Points)}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3.5 text-right font-bold text-navy-900">
                            {formatPoints(tx.NewBalance)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
