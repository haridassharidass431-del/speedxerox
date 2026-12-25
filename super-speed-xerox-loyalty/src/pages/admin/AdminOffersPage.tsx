import { CheckCircle2, Edit3, Gift, Plus, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { ApiError, loyaltyApi } from '../../services/api';
import type { LoyaltyOffer, OfferStatus } from '../../types/loyalty';
import { formatDateShort, formatPoints } from '../../utils/format';

export function AdminOffersPage() {
  const { token, clearInvalidSession } = useAdminAuth();
  const [offers, setOffers] = useState<LoyaltyOffer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LoyaltyOffer | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [pointsRequired, setPointsRequired] = useState('100');
  const [status, setStatus] = useState<OfferStatus>('Active');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<LoyaltyOffer | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadOffers = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const data = await loyaltyApi.listOffers(token);
      setOffers(data || []);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearInvalidSession();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to load offers.');
    } finally {
      setLoading(false);
    }
  }, [token, clearInvalidSession]);

  useEffect(() => {
    void loadOffers();
  }, [loadOffers]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setPointsRequired('100');
    setStatus('Active');
    setModalOpen(true);
  };

  const openEdit = (offer: LoyaltyOffer) => {
    setEditing(offer);
    setTitle(offer.Title);
    setDescription(offer.Description);
    setPointsRequired(String(offer.PointsRequired));
    setStatus(offer.Status);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      if (editing) {
        await loyaltyApi.updateOffer(token, {
          OfferID: editing.OfferID,
          Title: title.trim(),
          Description: description.trim(),
          PointsRequired: Math.max(0, Math.floor(Number(pointsRequired) || 0)),
          Status: status,
        });
        setFeedback(`Updated offer "${title.trim()}".`);
      } else {
        await loyaltyApi.createOffer(token, {
          Title: title.trim(),
          Description: description.trim(),
          PointsRequired: Math.max(0, Math.floor(Number(pointsRequired) || 0)),
          Status: status,
        });
        setFeedback(`Created offer "${title.trim()}".`);
      }
      setModalOpen(false);
      await loadOffers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save offer.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!token || !deleteTarget) return;
    setDeleting(true);
    try {
      await loyaltyApi.deleteOffer(token, deleteTarget.OfferID);
      setFeedback(`Deleted offer "${deleteTarget.Title}".`);
      setDeleteTarget(null);
      await loadOffers();
    } catch (err) {
      setDeleteTarget(null);
      setError(err instanceof Error ? err.message : 'Unable to delete offer.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">
            Manage Offers
          </h1>
          <p className="text-sm text-slate-500">
            Create and control loyalty offers visible on the customer Offers page.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-gold-300 shadow-sm hover:bg-royal-900"
        >
          <Plus className="h-4 w-4" />
          New Offer
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadOffers} />}
      {feedback && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading offers..." />
      ) : offers.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-royal-200 bg-white px-6 py-12 text-center">
          <Gift className="mx-auto h-10 w-10 text-royal-600" />
          <p className="mt-3 text-base font-bold text-navy-900">No offers created yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Add your first reward offer so members know what they can redeem.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer) => (
            <div
              key={offer.OfferID}
              className="flex flex-col rounded-2xl border border-royal-100 bg-white p-5 shadow-card"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    offer.Status === 'Active'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {offer.Status}
                </span>
                <span className="font-mono text-xs text-slate-400">{offer.OfferID}</span>
              </div>
              <p className="mt-3 text-2xl font-extrabold text-royal-900">
                {formatPoints(offer.PointsRequired)} pts
              </p>
              <h3 className="mt-1 text-base font-bold text-navy-900">{offer.Title}</h3>
              <p className="mt-2 flex-1 text-sm text-slate-600">{offer.Description}</p>
              <p className="mt-3 text-[11px] text-slate-400">
                Created {formatDateShort(offer.CreatedAt)}
              </p>
              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => openEdit(offer)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-royal-50 py-2 text-xs font-bold text-royal-800 hover:bg-royal-100"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(offer)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                  aria-label={`Delete ${offer.Title}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Offer Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-extrabold text-navy-900">
                {editing ? 'Edit Offer' : 'Create New Offer'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Offer Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Free Spiral Binding"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Description *
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain what the member receives and terms..."
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Points Required *
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={pointsRequired}
                  onChange={(e) => setPointsRequired(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as OfferStatus)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-navy-900 px-5 py-2 text-sm font-bold text-gold-300 disabled:opacity-60"
              >
                {saving ? 'Saving...' : editing ? 'Save Offer' : 'Create Offer'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Offer?"
        description={`Permanently delete "${deleteTarget?.Title || ''}" (${deleteTarget?.OfferID || ''})? This cannot be undone.`}
        confirmLabel="Delete Offer"
        destructive
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
