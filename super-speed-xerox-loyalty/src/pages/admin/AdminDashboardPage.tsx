import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  Coins,
  Gift,
  RefreshCw,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { ApiError, loyaltyApi } from '../../services/api';
import type { AdminDashboardStats } from '../../types/loyalty';
import {
  formatDateTime,
  formatPoints,
  getTransactionMeta,
  isCreditTransaction,
} from '../../utils/format';

export function AdminDashboardPage() {
  const { token, clearInvalidSession } = useAdminAuth();
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const data = await loyaltyApi.getDashboard(token);
      setStats(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearInvalidSession();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  }, [token, clearInvalidSession]);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">
            Dashboard Overview
          </h1>
          <p className="text-sm text-slate-500">
            Live loyalty card statistics from your Google Sheets database.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadStats}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <Link
            to="/admin/points"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gold-gradient px-4 py-2 text-xs font-extrabold text-navy-950 shadow-sm hover:brightness-105"
          >
            <Coins className="h-3.5 w-3.5" />
            Add / Deduct Points
          </Link>
          <Link
            to="/admin/members"
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-gold-300 hover:bg-royal-900"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Manage Members
          </Link>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadStats} />}

      {loading && <LoadingSpinner label="Loading live dashboard statistics..." />}

      {!loading && stats && (
        <>
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-royal-100 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Total Members
                </span>
                <Users className="h-5 w-5 text-royal-700" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-navy-900">
                {formatPoints(stats.totalMembers)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {stats.activeMembers} active • {stats.suspendedMembers} suspended
              </p>
            </div>

            <div className="rounded-2xl border border-royal-100 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Total Points Issued
                </span>
                <Sparkles className="h-5 w-5 text-emerald-600" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-emerald-700">
                {formatPoints(stats.totalPointsIssued)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {formatPoints(stats.totalPointsRedeemed)} redeemed / deducted
              </p>
            </div>

            <div className="rounded-2xl border border-gold-400/50 bg-brand-gradient p-5 text-white shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gold-200">
                  Active Points Balance
                </span>
                <Coins className="h-5 w-5 text-gold-300" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-gold-300">
                {formatPoints(stats.totalCurrentPoints)}
              </p>
              <p className="mt-1 text-xs text-slate-300">
                Across {stats.totalTransactions} logged transactions
              </p>
            </div>

            <div className="rounded-2xl border border-royal-100 bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Active Offers
                </span>
                <Gift className="h-5 w-5 text-royal-700" />
              </div>
              <p className="mt-2 text-3xl font-extrabold text-navy-900">
                {stats.activeOffersCount}
              </p>
              <Link
                to="/admin/offers"
                className="mt-1 inline-block text-xs font-bold text-royal-700 hover:underline"
              >
                Manage offers →
              </Link>
            </div>
          </div>

          {/* Category Breakdown */}
          <div className="rounded-2xl border border-royal-100 bg-white p-6 shadow-card">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-navy-900">
              <Award className="h-4 w-4 text-gold-600" />
              Members by Category
            </h2>
            {Object.keys(stats.categoryBreakdown).length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                No members yet. Add your first member from the Members page.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Object.entries(stats.categoryBreakdown).map(([cat, count]) => (
                  <div
                    key={cat}
                    className="rounded-xl border border-royal-100 bg-royal-50/50 px-4 py-3"
                  >
                    <p className="text-xs font-bold uppercase tracking-wider text-royal-700">
                      {cat}
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-navy-900">{count}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Transactions */}
          <div className="overflow-hidden rounded-2xl border border-royal-100 bg-white shadow-card">
            <div className="flex items-center justify-between border-b border-royal-100 px-6 py-4">
              <h2 className="text-base font-extrabold text-navy-900">Recent Transactions</h2>
              <Link
                to="/admin/transactions"
                className="text-xs font-bold text-royal-700 hover:underline"
              >
                View all →
              </Link>
            </div>

            {stats.recentTransactions.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-500">
                No points transactions recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Member</th>
                      <th className="px-5 py-3">Type</th>
                      <th className="px-5 py-3">Description</th>
                      <th className="px-5 py-3 text-right">Points</th>
                      <th className="px-5 py-3 text-right">New Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stats.recentTransactions.map((tx) => {
                      const meta = getTransactionMeta(tx.TransactionType);
                      const isCredit = isCreditTransaction(tx.TransactionType);
                      return (
                        <tr key={tx.TransactionID} className="hover:bg-royal-50/40">
                          <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">
                            {formatDateTime(tx.CreatedAt)}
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
                          <td
                            className={`whitespace-nowrap px-5 py-3 text-right font-bold ${
                              isCredit ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {meta.sign}
                            {formatPoints(tx.Points)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3 text-right font-bold text-navy-900">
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
        </>
      )}
    </div>
  );
}
