import { CheckCircle2, Coins, MinusCircle, PlusCircle, Search } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DigitalLoyaltyCard } from '../../components/DigitalLoyaltyCard';
import { ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { ApiError, loyaltyApi } from '../../services/api';
import type { AdminMember, TransactionType } from '../../types/loyalty';
import { formatPoints, isCreditTransaction } from '../../utils/format';

const PRESET_POINTS = [10, 25, 50, 100, 250, 500];

const TX_OPTIONS: Array<{ value: TransactionType; label: string; desc: string }> = [
  { value: 'EARN', label: 'Earn Points (+)', desc: 'Credit points for a purchase or order' },
  { value: 'REDEEM', label: 'Redeem Points (-)', desc: 'Deduct points for an offer redemption' },
  { value: 'ADJUST_ADD', label: 'Admin Bonus (+)', desc: 'Add manual bonus/correction points' },
  { value: 'ADJUST_DEDUCT', label: 'Admin Deduct (-)', desc: 'Deduct correction points' },
];

export function AdminPointsPage() {
  const { token, clearInvalidSession } = useAdminAuth();
  const [searchParams] = useSearchParams();
  const preselectedId = searchParams.get('memberId') || '';

  const [members, setMembers] = useState<AdminMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(preselectedId);
  const [txType, setTxType] = useState<TransactionType>('EARN');
  const [pointsInput, setPointsInput] = useState('');
  const [description, setDescription] = useState('');

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadMembers = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const data = await loyaltyApi.listMembers(token);
      setMembers(data || []);
      if (preselectedId) {
        setSelectedId(preselectedId);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearInvalidSession();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to load members.');
    } finally {
      setLoading(false);
    }
  }, [token, preselectedId, clearInvalidSession]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members.slice(0, 12);
    return members.filter((m) =>
      [m.MemberID, m.FullName, m.Phone, m.MembershipCard].join(' ').toLowerCase().includes(q)
    );
  }, [members, search]);

  const selectedMember = useMemo(
    () => members.find((m) => m.MemberID === selectedId) || null,
    [members, selectedId]
  );

  const parsedPoints = Number(pointsInput);
  const isCredit = isCreditTransaction(txType);
  const projectedBalance = selectedMember
    ? isCredit
      ? selectedMember.TotalPoints + (Number.isFinite(parsedPoints) ? parsedPoints : 0)
      : selectedMember.TotalPoints - (Number.isFinite(parsedPoints) ? parsedPoints : 0)
    : 0;

  const handleOpenConfirm = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!selectedMember) {
      setError('Please select a member first.');
      return;
    }
    if (!Number.isInteger(parsedPoints) || parsedPoints <= 0) {
      setError('Enter a valid positive whole number of points.');
      return;
    }
    if (!isCredit && projectedBalance < 0) {
      setError(
        `Cannot deduct ${parsedPoints} points. Available balance is ${selectedMember.TotalPoints} points.`
      );
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmSubmit = async () => {
    if (!token || !selectedMember) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await loyaltyApi.adjustPoints(token, {
        MemberID: selectedMember.MemberID,
        TransactionType: txType,
        Points: parsedPoints,
        Description: description.trim() || undefined,
      });

      setMembers((prev) =>
        prev.map((m) => (m.MemberID === res.member.MemberID ? res.member : m))
      );
      setSuccessMsg(
        `Updated ${res.member.FullName} (${res.member.MemberID}): ${isCredit ? '+' : '-'}${parsedPoints} pts. New balance: ${formatPoints(res.member.TotalPoints)} pts.`
      );
      setPointsInput('');
      setDescription('');
      setConfirmOpen(false);
    } catch (err) {
      setConfirmOpen(false);
      if (err instanceof ApiError && err.status === 401) {
        clearInvalidSession();
        return;
      }
      setError(err instanceof Error ? err.message : 'Points update failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">
          Points Manager
        </h1>
        <p className="text-sm text-slate-500">
          Add, redeem, or adjust member points securely with atomic server-side logging.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      {successMsg && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading member directory..." />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          {/* Left: Select Member */}
          <div className="space-y-4 rounded-2xl border border-royal-100 bg-white p-5 shadow-card">
            <h2 className="text-base font-extrabold text-navy-900">1. Select Member</h2>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Name, ID, Phone, or Card..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm focus:border-royal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-royal-200"
              />
            </div>

            {filteredMembers.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No matching members found.
              </p>
            ) : (
              <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                {filteredMembers.map((m) => {
                  const active = m.MemberID === selectedId;
                  return (
                    <button
                      key={m.MemberID}
                      type="button"
                      onClick={() => {
                        setSelectedId(m.MemberID);
                        setError('');
                        setSuccessMsg('');
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
                        active
                          ? 'border-royal-700 bg-royal-50 ring-1 ring-royal-700'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-navy-900">
                          {m.FullName}
                        </p>
                        <p className="font-mono text-xs text-slate-500">
                          {m.MemberID} • {m.Phone}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-extrabold text-royal-900">
                          {formatPoints(m.TotalPoints)}
                        </p>
                        <p
                          className={`text-[10px] font-bold uppercase ${
                            m.Status === 'Suspended' ? 'text-rose-600' : 'text-emerald-600'
                          }`}
                        >
                          {m.Status}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Adjust Points Form */}
          <div className="space-y-5">
            {selectedMember && (
              <DigitalLoyaltyCard member={selectedMember} showQrActions={false} compact />
            )}

            <form
              onSubmit={handleOpenConfirm}
              className="space-y-5 rounded-2xl border border-royal-100 bg-white p-6 shadow-card"
            >
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-extrabold text-navy-900">
                  <Coins className="h-5 w-5 text-gold-600" />
                  2. Update Points Balance
                </h2>
                {selectedMember && (
                  <span className="rounded-full bg-royal-50 px-3 py-1 text-xs font-bold text-royal-800">
                    Current: {formatPoints(selectedMember.TotalPoints)} pts
                  </span>
                )}
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {TX_OPTIONS.map((opt) => {
                  const credit = isCreditTransaction(opt.value);
                  const active = txType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setTxType(opt.value)}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                        active
                          ? credit
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                            : 'border-rose-500 bg-rose-50 text-rose-900'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {credit ? (
                        <PlusCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <MinusCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      )}
                      <div>
                        <p className="text-xs font-bold">{opt.label}</p>
                        <p className="text-[11px] opacity-75">{opt.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div>
                <label
                  htmlFor="points-amount"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  Points Amount
                </label>
                <input
                  id="points-amount"
                  type="number"
                  min={1}
                  step={1}
                  value={pointsInput}
                  onChange={(e) => setPointsInput(e.target.value)}
                  placeholder="Enter whole number (e.g. 50)"
                  required
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-lg font-extrabold text-navy-900 focus:border-royal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-royal-200"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {PRESET_POINTS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPointsInput(String(preset))}
                      className="rounded-lg border border-royal-200 bg-royal-50 px-3 py-1 text-xs font-bold text-royal-800 hover:bg-royal-100"
                    >
                      {isCredit ? '+' : '-'}
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="points-note"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  Description / Bill Reference (Optional)
                </label>
                <input
                  id="points-note"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Bill #204 – Spiral binding & color print"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-navy-900 focus:border-royal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-royal-200"
                />
              </div>

              {selectedMember && parsedPoints > 0 && Number.isInteger(parsedPoints) && (
                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                  <span className="font-semibold text-slate-600">Projected New Balance</span>
                  <span
                    className={`text-lg font-extrabold ${
                      projectedBalance < 0 ? 'text-rose-600' : 'text-navy-900'
                    }`}
                  >
                    {formatPoints(projectedBalance)} pts
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={!selectedMember}
                className={`flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold text-white shadow-sm transition disabled:opacity-50 ${
                  isCredit
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {isCredit ? (
                  <PlusCircle className="h-4 w-4" />
                ) : (
                  <MinusCircle className="h-4 w-4" />
                )}
                {isCredit ? 'Add Points to Card' : 'Deduct Points from Card'}
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title={isCredit ? 'Confirm Adding Points' : 'Confirm Deducting Points'}
        description={
          selectedMember
            ? `${isCredit ? 'Add' : 'Deduct'} ${formatPoints(parsedPoints)} points (${txType}) for ${selectedMember.FullName} (${selectedMember.MemberID})? Balance will change from ${formatPoints(selectedMember.TotalPoints)} to ${formatPoints(projectedBalance)} points.`
            : ''
        }
        confirmLabel={isCredit ? 'Confirm & Add Points' : 'Confirm & Deduct'}
        destructive={!isCredit}
        loading={submitting}
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
