import { Gift, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { EmptyState, ErrorBanner, LoadingSpinner } from '../components/FeedbackStates';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { usePublicConfig } from '../hooks/usePublicConfig';
import { isBackendConfigured, loyaltyApi } from '../services/api';
import type { LoyaltyOffer } from '../types/loyalty';
import { buildWhatsAppLink } from '../utils/brand';
import { formatDateShort, formatPoints } from '../utils/format';

export function OffersPage() {
  const { config } = usePublicConfig();
  const [offers, setOffers] = useState<LoyaltyOffer[]>([]);
  const [loading, setLoading] = useState(isBackendConfigured());
  const [error, setError] = useState('');

  const loadOffers = useCallback(async () => {
    if (!isBackendConfigured()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await loyaltyApi.getPublicOffers();
      setOffers(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load offers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOffers();
  }, [loadOffers]);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div className="text-center">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full bg-royal-100 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-royal-800">
          <Gift className="h-3.5 w-3.5" />
          Member Rewards
        </div>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-navy-900">
          Loyalty Offers & Benefits
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
          Redeem your accumulated points directly at SUPER SPEED XEROX Thiruvarur or inquire
          on WhatsApp.
        </p>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadOffers} />}

      {loading && <LoadingSpinner label="Loading current offers..." />}

      {!loading && !isBackendConfigured() && (
        <EmptyState
          icon={<Gift className="h-7 w-7" />}
          title="Live Offers Appear Here Once Connected"
          description="Connect your Google Apps Script backend URL to load offers managed by the store admin."
        />
      )}

      {!loading && isBackendConfigured() && offers.length === 0 && !error && (
        <EmptyState
          icon={<Gift className="h-7 w-7" />}
          title="No Active Offers Right Now"
          description="Our team regularly updates loyalty rewards and exam-season discounts. Check back soon or contact us on WhatsApp."
        />
      )}

      {!loading && offers.length > 0 && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer) => {
            const waLink = buildWhatsAppLink(
              config.whatsapp,
              `Hello SUPER SPEED XEROX! I would like to redeem the offer: "${offer.Title}" (${offer.PointsRequired} pts).`
            );
            return (
              <div
                key={offer.OfferID}
                className="flex flex-col overflow-hidden rounded-3xl border border-royal-100 bg-white shadow-card transition hover:border-gold-400/70"
              >
                <div className="bg-brand-gradient px-6 py-5 text-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-gold-500/20 border border-gold-400/50 px-2.5 py-0.5 text-[11px] font-bold text-gold-200">
                      <Sparkles className="h-3 w-3" />
                      Active Offer
                    </span>
                    <span className="font-mono text-xs text-slate-300">{offer.OfferID}</span>
                  </div>
                  <p className="mt-4 text-3xl font-extrabold text-gold-300">
                    {formatPoints(offer.PointsRequired)}
                    <span className="ml-1.5 text-xs font-bold uppercase text-white/90">
                      Points
                    </span>
                  </p>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <h2 className="text-lg font-extrabold text-navy-900">{offer.Title}</h2>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">
                    {offer.Description}
                  </p>
                  <p className="mt-4 text-[11px] text-slate-400">
                    Added {formatDateShort(offer.CreatedAt)}
                  </p>
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    Inquire / Redeem on WhatsApp
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
