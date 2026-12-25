import { Award, Medal, ShieldCheck, Trophy } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/FeedbackStates';
import { isBackendConfigured, loyaltyApi } from '../services/api';
import type { LeaderboardData } from '../types/loyalty';
import { formatPoints, getCategoryStyle } from '../utils/format';

export function LeaderboardPage() {
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [loading, setLoading] = useState(isBackendConfigured());
  const [error, setError] = useState('');

  const loadLeaderboard = useCallback(async () => {
    if (!isBackendConfigured()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await loyaltyApi.getLeaderboard();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load leaderboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLeaderboard();
  }, [loadLeaderboard]);

  const topThree = data?.entries.slice(0, 3) || [];

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <div className="text-center">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-gold-100 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-gold-700">
          <Trophy className="h-3.5 w-3.5" />
          Community Rankings
        </div>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-900">
          {data?.title || 'Loyalty Leaderboard'}
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
          Celebrating our top SUPER SPEED XEROX loyalty members.
        </p>
      </div>

      {/* Privacy Notice */}
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-royal-100 bg-white px-4 py-2.5 text-xs text-slate-600 shadow-sm">
        <ShieldCheck className="h-4 w-4 text-emerald-600" />
        <span>
          Privacy First: Only rank, name, membership category, and total points are shown. No
          private customer data is ever displayed.
        </span>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadLeaderboard} />}

      {loading && <LoadingSpinner label="Loading leaderboard..." />}

      {!loading && !isBackendConfigured() && (
        <EmptyState
          icon={<Trophy className="h-7 w-7" />}
          title="Connect Backend to Display Live Rankings"
          description="No placeholder customer records are shown as live production data. Connect your Google Sheets Apps Script URL to populate the real leaderboard."
        />
      )}

      {!loading && isBackendConfigured() && data && !data.enabled && (
        <EmptyState
          icon={<Trophy className="h-7 w-7" />}
          title="Leaderboard Currently Hidden"
          description="The store administrator has temporarily paused the public leaderboard. Please check back soon."
        />
      )}

      {!loading && data && data.enabled && data.entries.length === 0 && (
        <EmptyState
          icon={<Trophy className="h-7 w-7" />}
          title="No Rankings Yet"
          description="Once active members begin earning loyalty points, the top rankings will appear here automatically."
        />
      )}

      {!loading && data && data.enabled && data.entries.length > 0 && (
        <>
          {/* Top 3 Podium Cards */}
          {topThree.length > 0 && (
            <div className="grid gap-4 md:grid-cols-3">
              {topThree.map((entry) => {
                const isFirst = entry.Rank === 1;
                return (
                  <div
                    key={entry.Rank}
                    className={`rounded-3xl border p-6 text-center shadow-card ${
                      isFirst
                        ? 'bg-brand-gradient border-gold-400/60 text-white shadow-premium'
                        : 'border-royal-100 bg-white text-navy-900'
                    }`}
                  >
                    <div
                      className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${
                        entry.Rank === 1
                          ? 'bg-gold-gradient text-navy-950'
                          : entry.Rank === 2
                          ? 'bg-slate-200 text-slate-800'
                          : 'bg-amber-200 text-amber-900'
                      }`}
                    >
                      {entry.Rank === 1 ? (
                        <Trophy className="h-6 w-6" />
                      ) : (
                        <Medal className="h-6 w-6" />
                      )}
                    </div>
                    <p
                      className={`mt-3 text-xs font-bold uppercase tracking-widest ${
                        isFirst ? 'text-gold-300' : 'text-royal-700'
                      }`}
                    >
                      Rank #{entry.Rank}
                    </p>
                    <h2 className="mt-1 truncate text-lg font-extrabold">{entry.FullName}</h2>
                    <span
                      className={`mt-2 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                        isFirst
                          ? 'border-gold-400/50 bg-gold-500/20 text-gold-200'
                          : getCategoryStyle(entry.Category).pill
                      }`}
                    >
                      <Award className="h-3 w-3" />
                      {entry.Category}
                    </span>
                    <p
                      className={`mt-4 text-3xl font-extrabold ${
                        isFirst ? 'text-gold-300' : 'text-royal-900'
                      }`}
                    >
                      {formatPoints(entry.TotalPoints)}
                      <span className="ml-1 text-xs font-semibold opacity-80">PTS</span>
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Full Table */}
          <div className="overflow-hidden rounded-3xl border border-royal-100 bg-white shadow-card">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-navy-950 text-xs font-bold uppercase tracking-wider text-gold-300">
                  <tr>
                    <th className="px-6 py-4 w-24">Rank</th>
                    <th className="px-6 py-4">Customer Name</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4 text-right">Total Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.entries.map((entry) => {
                    const style = getCategoryStyle(entry.Category);
                    return (
                      <tr key={entry.Rank} className="hover:bg-royal-50/40">
                        <td className="whitespace-nowrap px-6 py-4 font-extrabold text-navy-900">
                          #{entry.Rank}
                        </td>
                        <td className="px-6 py-4 font-semibold text-navy-900">
                          {entry.FullName}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${style.pill}`}
                          >
                            <Award className="h-3 w-3" />
                            {entry.Category}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-right font-extrabold text-royal-900">
                          {formatPoints(entry.TotalPoints)} pts
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
