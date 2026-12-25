import { CheckCircle2, Plus, Save, Trash2, Trophy } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ErrorBanner, LoadingSpinner } from '../../components/FeedbackStates';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { usePublicConfig } from '../../hooks/usePublicConfig';
import { ApiError, loyaltyApi } from '../../services/api';
import type { MembershipCategoryConfig } from '../../types/loyalty';
import { DEFAULT_CATEGORIES } from '../../utils/brand';

export function AdminSettingsPage() {
  const { token, clearInvalidSession } = useAdminAuth();
  const { refresh: refreshPublicConfig } = usePublicConfig();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [leaderboardEnabled, setLeaderboardEnabled] = useState(true);
  const [leaderboardTitle, setLeaderboardTitle] = useState('Top Loyalty Champions');
  const [leaderboardLimit, setLeaderboardLimit] = useState('25');
  const [autoUpgradeEnabled, setAutoUpgradeEnabled] = useState(false);

  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [businessHours, setBusinessHours] = useState('');
  const [pointsEarnRule, setPointsEarnRule] = useState('');
  const [categories, setCategories] = useState<MembershipCategoryConfig[]>(DEFAULT_CATEGORIES);

  const loadSettings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const map = await loyaltyApi.getSettings(token);
      setLeaderboardEnabled(String(map.leaderboard_enabled || 'true').toLowerCase() !== 'false');
      setLeaderboardTitle(map.leaderboard_title || 'Top Loyalty Champions');
      setLeaderboardLimit(map.leaderboard_limit || '25');
      setAutoUpgradeEnabled(String(map.auto_upgrade_enabled || 'false').toLowerCase() === 'true');
      setPhone(map.contact_phone || '');
      setWhatsapp(map.contact_whatsapp || '');
      setEmail(map.contact_email || '');
      setAddress(map.contact_address || '');
      setBusinessHours(map.business_hours || '');
      setPointsEarnRule(map.points_earn_rule || '');

      try {
        const parsed = JSON.parse(map.membership_categories || '[]');
        if (Array.isArray(parsed) && parsed.length > 0) setCategories(parsed);
      } catch {
        setCategories(DEFAULT_CATEGORIES);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearInvalidSession();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to load settings.');
    } finally {
      setLoading(false);
    }
  }, [token, clearInvalidSession]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const updateCategory = (
    idx: number,
    patch: Partial<MembershipCategoryConfig>
  ) => {
    setCategories((prev) => prev.map((c, i) => (i === idx ? { ...c, ...patch } : c)));
  };

  const addCategory = () => {
    setCategories((prev) => [
      ...prev,
      {
        name: 'New Tier',
        color: '#4C1D95',
        badgeLabel: 'Member',
        minPointsHint: 'Admin Assigned',
        benefits: ['Custom loyalty benefit'],
      },
    ]);
  };

  const removeCategory = (idx: number) => {
    setCategories((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setError('');
    setFeedback('');

    try {
      const cleanedCategories = categories
        .filter((c) => c.name.trim())
        .map((c) => ({
          ...c,
          name: c.name.trim(),
          benefits: c.benefits.map((b) => b.trim()).filter(Boolean),
        }));

      await loyaltyApi.saveSettings(token, {
        leaderboard_enabled: leaderboardEnabled ? 'true' : 'false',
        leaderboard_title: leaderboardTitle.trim() || 'Top Loyalty Champions',
        leaderboard_limit: String(Math.max(1, Math.min(100, Number(leaderboardLimit) || 25))),
        auto_upgrade_enabled: autoUpgradeEnabled ? 'true' : 'false',
        contact_phone: phone.trim(),
        contact_whatsapp: whatsapp.trim(),
        contact_email: email.trim(),
        contact_address: address.trim(),
        business_hours: businessHours.trim(),
        points_earn_rule: pointsEarnRule.trim(),
        membership_categories: JSON.stringify(cleanedCategories),
      });

      await refreshPublicConfig();
      setFeedback('Settings saved to Google Sheets and refreshed live.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-900">
            Leaderboard & Settings
          </h1>
          <p className="text-sm text-slate-500">
            Configure leaderboard visibility, membership categories, and store contact details.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving || loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-bold text-gold-300 shadow-sm hover:bg-royal-900 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadSettings} />}
      {feedback && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          <span>{feedback}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading settings..." />
      ) : (
        <>
          {/* Leaderboard Settings */}
          <section className="rounded-2xl border border-royal-100 bg-white p-6 shadow-card space-y-4">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-navy-900">
              <Trophy className="h-4 w-4 text-gold-600" />
              Leaderboard Controls
            </h2>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <input
                type="checkbox"
                checked={leaderboardEnabled}
                onChange={(e) => setLeaderboardEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-royal-800"
              />
              <div>
                <p className="text-sm font-bold text-navy-900">Enable Public Leaderboard</p>
                <p className="text-xs text-slate-500">
                  Shows Rank, Name, Category, and Total Points only for Active members.
                </p>
              </div>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Leaderboard Title
                </label>
                <input
                  type="text"
                  value={leaderboardTitle}
                  onChange={(e) => setLeaderboardTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Max Members Displayed (1–100)
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={leaderboardLimit}
                  onChange={(e) => setLeaderboardLimit(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
          </section>

          {/* Membership Categories */}
          <section className="rounded-2xl border border-royal-100 bg-white p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-navy-900">
                Membership Categories & Benefits
              </h2>
              <button
                type="button"
                onClick={addCategory}
                className="inline-flex items-center gap-1 rounded-xl bg-royal-50 px-3 py-1.5 text-xs font-bold text-royal-800 hover:bg-royal-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Tier
              </button>
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <input
                type="checkbox"
                checked={autoUpgradeEnabled}
                onChange={(e) => setAutoUpgradeEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-royal-800"
              />
              <div>
                <p className="text-sm font-bold text-navy-900">
                  Display Automatic Upgrade Guidelines Notice
                </p>
                <p className="text-xs text-slate-500">
                  Off by default — member categories remain manually assigned by admins.
                </p>
              </div>
            </label>

            <div className="space-y-4">
              {categories.map((cat, idx) => (
                <div
                  key={`${cat.name}-${idx}`}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                >
                  <div className="grid gap-3 sm:grid-cols-[1fr_110px_1fr_auto] sm:items-end">
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500">
                        Category Name
                      </label>
                      <input
                        type="text"
                        value={cat.name}
                        onChange={(e) => updateCategory(idx, { name: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500">
                        Color
                      </label>
                      <input
                        type="color"
                        value={cat.color || '#2E1065'}
                        onChange={(e) => updateCategory(idx, { color: e.target.value })}
                        className="mt-1 h-10 w-full cursor-pointer rounded-xl border border-slate-300 bg-white p-1"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase text-slate-500">
                        Requirement Label
                      </label>
                      <input
                        type="text"
                        value={cat.minPointsHint}
                        onChange={(e) =>
                          updateCategory(idx, { minPointsHint: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    {categories.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeCategory(idx)}
                        className="inline-flex h-10 items-center justify-center rounded-xl bg-rose-50 px-3 text-rose-700 hover:bg-rose-100"
                        aria-label="Remove tier"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500">
                      Benefits (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={cat.benefits.join('\n')}
                      onChange={(e) =>
                        updateCategory(idx, { benefits: e.target.value.split('\n') })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Brand Contact Info */}
          <section className="rounded-2xl border border-royal-100 bg-white p-6 shadow-card space-y-4">
            <h2 className="text-base font-extrabold text-navy-900">
              Store Contact Information
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                  WhatsApp Number (with 91)
                </label>
                <input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Full Store Address
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Hours & Delivery Line
              </label>
              <input
                type="text"
                value={businessHours}
                onChange={(e) => setBusinessHours(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                Points Earning Note
              </label>
              <input
                type="text"
                value={pointsEarnRule}
                onChange={(e) => setPointsEarnRule(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          </section>
        </>
      )}
    </form>
  );
}
