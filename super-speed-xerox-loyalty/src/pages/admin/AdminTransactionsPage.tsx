import { ArrowDownRight, ArrowUpRight, RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { ApiError, loyaltyApi } from '../../services/api';
import type { AdminTransaction } from '../../types/loyalty';
import {
  formatDateTime,
  formatPoints,
  getTransactionMeta,
  isCreditTransaction,
} from '../../utils/format';

export function AdminTransactionsPage() {
  const { token, clearInvalidSession } = useAdminAuth();
  const [rows, setRows] = useState<AdminTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [memberId, setMemberId] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const loadTransactions = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const data = await loyaltyApi.listTransactions(token, {
        memberId: memberId.trim() || undefined,
        type: typeFilter,
        limit: 200,
      });
      setRows(data || []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearInvalidSession();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to load transactions.');
    } finally {
      setLoading(false);
    }
  }, [token, memberId, typeFilter, clearInvalidSession]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadTransactions(), 200);
    return () => window.clearTimeout(t);
  }, [loadTransactions]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">
            Transactions Audit Log
          </h1>
          <p className="text-sm text-slate-500">
            Every earned, redeemed, and adjusted point change stored in POINTS_TRANSACTIONS.
          </p>
        </div>
        <button
          type="button"
          onClick={loadTransactions}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadTransactions} />}

      <div className="grid gap-3 rounded-2xl border border-royal-100 bg-white p-4 shadow-card sm:grid-cols-[1fr_200px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={memberId}
            onChange={(e) => setMemberId(e.target.value)}
            placeholder="Filter by exact Membership ID (e.g. SSX-2026-0001)"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm focus:border-royal-700 focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by transaction type"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-navy-900"
        >
          <option value="ALL">All Types</option>
          <option value="EARN">Earn (+)</option>
          <option value="REDEEM">Redeem (-)</option>
          <option value="ADJUST_ADD">Admin Bonus (+)</option>
          <option value="ADJUST_DEDUCT">Admin Deduct (-)</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-royal-100 bg-white shadow-card">
        {loading ? (
          <LoadingSpinner label="Loading transactions..." />
        ) : rows.length === 0 ? (
          <p className="px-6 py-12 text-center text-sm text-slate-500">
            No matching transactions found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Date & ID</th>
                  <th className="px-5 py-3">Member</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3 text-right">Prev</th>
                  <th className="px-5 py-3 text-right">Change</th>
                  <th className="px-5 py-3 text-right">New</th>
                  <th className="px-5 py-3">Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((tx) => {
                  const meta = getTransactionMeta(tx.TransactionType);
                  const isCredit = isCreditTransaction(tx.TransactionType);
                  return (
                    <tr key={tx.TransactionID} className="hover:bg-royal-50/40">
                      <td className="whitespace-nowrap px-5 py-3">
                        <p className="text-xs font-semibold text-navy-900">
                          {formatDateTime(tx.CreatedAt)}
                        </p>
                        <p className="font-mono text-[10px] text-slate-400">
                          {tx.TransactionID}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        <p className="font-bold text-navy-900">
                          {tx.MemberName || tx.MemberID}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500">{tx.MemberID}</p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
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
                      <td className="px-5 py-3 text-slate-700">{tx.Description}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-right text-slate-500">
                        {formatPoints(tx.PreviousBalance)}
                      </td>
                      <td
                        className={`whitespace-nowrap px-5 py-3 text-right font-bold ${
                          isCredit ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {meta.sign}
                        {formatPoints(tx.Points)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right font-extrabold text-navy-900">
                        {formatPoints(tx.NewBalance)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-slate-500">
                        {tx.AdminID}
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
  );
}
