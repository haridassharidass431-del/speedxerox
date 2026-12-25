import {
  Ban,
  CheckCircle2,
  Coins,
  Edit3,
  Plus,
  QrCode,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DigitalLoyaltyCard } from '../../components/DigitalLoyaltyCard';
import { ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { usePublicConfig } from '../../hooks/usePublicConfig';
import { ApiError, loyaltyApi } from '../../services/api';
import type { AdminMember, MemberStatus } from '../../types/loyalty';
import { formatPoints, getCategoryStyle } from '../../utils/format';

interface MemberFormState {
  MemberID: string;
  FullName: string;
  Phone: string;
  Email: string;
  Address: string;
  Category: string;
  Status: MemberStatus;
  InitialPoints: string;
  OpeningNote: string;
}

const EMPTY_FORM: MemberFormState = {
  MemberID: '',
  FullName: '',
  Phone: '',
  Email: '',
  Address: '',
  Category: 'Silver',
  Status: 'Active',
  InitialPoints: '0',
  OpeningNote: 'Welcome opening balance',
};

export function AdminMembersPage() {
  const { token, clearInvalidSession } = useAdminAuth();
  const { config } = usePublicConfig();
  const categories = config.categories.map((c) => c.name);

  const [members, setMembers] = useState<AdminMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<AdminMember | null>(null);
  const [form, setForm] = useState<MemberFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [previewMember, setPreviewMember] = useState<AdminMember | null>(null);
  const [statusTarget, setStatusTarget] = useState<AdminMember | null>(null);
  const [togglingStatus, setTogglingStatus] = useState(false);

  const loadMembers = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const data = await loyaltyApi.listMembers(token, {
        search: search.trim(),
        status: statusFilter,
        category: categoryFilter,
      });
      setMembers(data || []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearInvalidSession();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to load members.');
    } finally {
      setLoading(false);
    }
  }, [token, search, statusFilter, categoryFilter, clearInvalidSession]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadMembers();
    }, 200);
    return () => window.clearTimeout(timer);
  }, [loadMembers]);

  const openCreateModal = () => {
    setEditingMember(null);
    setForm({ ...EMPTY_FORM, Category: categories[0] || 'Silver' });
    setModalOpen(true);
    setError('');
  };

  const openEditModal = (m: AdminMember) => {
    setEditingMember(m);
    setForm({
      MemberID: m.MemberID,
      FullName: m.FullName,
      Phone: m.Phone,
      Email: m.Email,
      Address: m.Address,
      Category: m.Category,
      Status: m.Status,
      InitialPoints: '0',
      OpeningNote: '',
    });
    setModalOpen(true);
    setError('');
  };

  const handleSaveMember = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setError('');
    setFeedback('');

    try {
      if (editingMember) {
        await loyaltyApi.updateMember(token, {
          MemberID: editingMember.MemberID,
          FullName: form.FullName.trim(),
          Phone: form.Phone.trim(),
          Email: form.Email.trim(),
          Address: form.Address.trim(),
          Category: form.Category,
          Status: form.Status,
        });
        setFeedback(`Updated member ${editingMember.MemberID} successfully.`);
      } else {
        const created = await loyaltyApi.createMember(token, {
          MemberID: form.MemberID.trim() || undefined,
          FullName: form.FullName.trim(),
          Phone: form.Phone.trim(),
          Email: form.Email.trim(),
          Address: form.Address.trim(),
          Category: form.Category,
          Status: form.Status,
          InitialPoints: Math.max(0, Math.floor(Number(form.InitialPoints) || 0)),
          OpeningNote: form.OpeningNote.trim() || 'Welcome opening balance',
        });
        setFeedback(`Created member ${created.FullName} (${created.MemberID})!`);
      }
      setModalOpen(false);
      await loadMembers();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearInvalidSession();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to save member.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!token || !statusTarget) return;
    setTogglingStatus(true);
    const nextStatus: MemberStatus =
      statusTarget.Status === 'Active' ? 'Suspended' : 'Active';
    try {
      await loyaltyApi.setMemberStatus(token, statusTarget.MemberID, nextStatus);
      setFeedback(`Member ${statusTarget.MemberID} is now ${nextStatus}.`);
      setStatusTarget(null);
      await loadMembers();
    } catch (err) {
      setStatusTarget(null);
      setError(err instanceof Error ? err.message : 'Unable to update status.');
    } finally {
      setTogglingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">Members</h1>
          <p className="text-sm text-slate-500">
            Register new customers, edit details, view QR cards, or suspend/activate accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-gold-300 shadow-sm hover:bg-royal-900"
        >
          <UserPlus className="h-4 w-4" />
          Add New Member
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadMembers} />}

      {feedback && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-royal-100 bg-white p-4 shadow-card sm:grid-cols-[1fr_170px_170px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Name, ID, Phone, Card..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm focus:border-royal-700 focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-navy-900"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-navy-900"
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Suspended">Suspended</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-royal-100 bg-white shadow-card">
        {loading ? (
          <LoadingSpinner label="Loading members..." />
        ) : members.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-navy-900">No members found.</p>
            <p className="mt-1 text-xs text-slate-500">
              Add your first loyalty member to start issuing points.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-royal-900 px-4 py-2 text-xs font-bold text-gold-300"
            >
              <Plus className="h-4 w-4" />
              Add Member
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Member</th>
                  <th className="px-5 py-3.5">Phone / Card</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5 text-right">Points</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((m) => (
                  <tr key={m.MemberID} className="hover:bg-royal-50/40">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-navy-900">{m.FullName}</p>
                      <p className="font-mono text-xs text-royal-700">{m.MemberID}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <p className="font-medium text-navy-900">{m.Phone}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {m.MembershipCard}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                          getCategoryStyle(m.Category).pill
                        }`}
                      >
                        {m.Category}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-extrabold text-royal-900">
                      {formatPoints(m.TotalPoints)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          m.Status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {m.Status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/admin/points?memberId=${encodeURIComponent(m.MemberID)}`}
                          title="Add or deduct points"
                          className="rounded-lg bg-gold-100 p-2 text-gold-700 hover:bg-gold-200"
                        >
                          <Coins className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setPreviewMember(m)}
                          title="View QR loyalty card"
                          className="rounded-lg bg-royal-50 p-2 text-royal-800 hover:bg-royal-100"
                        >
                          <QrCode className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(m)}
                          title="Edit member"
                          className="rounded-lg bg-slate-100 p-2 text-navy-900 hover:bg-slate-200"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setStatusTarget(m)}
                          title={m.Status === 'Active' ? 'Suspend member' : 'Activate member'}
                          className={`rounded-lg p-2 ${
                            m.Status === 'Active'
                              ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          <Ban className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveMember}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-extrabold text-navy-900">
                {editingMember ? `Edit Member (${editingMember.MemberID})` : 'Add New Member'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {!editingMember && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Custom Membership ID (Optional)
                </label>
                <input
                  type="text"
                  value={form.MemberID}
                  onChange={(e) => setForm({ ...form, MemberID: e.target.value })}
                  placeholder="Leave blank to auto-generate (SSX-2026-0001)"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono"
                />
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.FullName}
                  onChange={(e) => setForm({ ...form, FullName: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={form.Phone}
                  onChange={(e) => setForm({ ...form, Phone: e.target.value })}
                  placeholder="10-digit mobile number"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Email (Optional)
              </label>
              <input
                type="email"
                value={form.Email}
                onChange={(e) => setForm({ ...form, Email: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Address (Optional)
              </label>
              <textarea
                rows={2}
                value={form.Address}
                onChange={(e) => setForm({ ...form, Address: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Category
                </label>
                <select
                  value={form.Category}
                  onChange={(e) => setForm({ ...form, Category: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Status
                </label>
                <select
                  value={form.Status}
                  onChange={(e) =>
                    setForm({ ...form, Status: e.target.value as MemberStatus })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                >
                  <option value="Active">Active</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>
            </div>

            {!editingMember && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Opening Points
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={form.InitialPoints}
                    onChange={(e) => setForm({ ...form, InitialPoints: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                    Opening Note
                  </label>
                  <input
                    type="text"
                    value={form.OpeningNote}
                    onChange={(e) => setForm({ ...form, OpeningNote: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-navy-900 px-5 py-2 text-sm font-bold text-gold-300 hover:bg-royal-900 disabled:opacity-60"
              >
                {saving
                  ? 'Saving...'
                  : editingMember
                  ? 'Save Changes'
                  : 'Create Member'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* QR Card Preview Modal */}
      {previewMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPreviewMember(null)}
                className="rounded-full bg-white p-2 text-navy-900 shadow-lg hover:bg-slate-100"
                aria-label="Close preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <DigitalLoyaltyCard member={previewMember} />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={
          statusTarget?.Status === 'Active' ? 'Suspend Member?' : 'Activate Member?'
        }
        description={
          statusTarget
            ? statusTarget.Status === 'Active'
              ? `Suspending ${statusTarget.FullName} (${statusTarget.MemberID}) hides them from the public leaderboard and prevents earning or redeeming points.`
              : `Reactivate ${statusTarget.FullName} (${statusTarget.MemberID}) so they can earn and redeem loyalty points again.`
            : ''
        }
        confirmLabel={
          statusTarget?.Status === 'Active' ? 'Suspend Account' : 'Activate Account'
        }
        destructive={statusTarget?.Status === 'Active'}
        loading={togglingStatus}
        onConfirm={handleConfirmToggleStatus}
        onCancel={() => setStatusTarget(null)}
      />
    </div>
  );
}
