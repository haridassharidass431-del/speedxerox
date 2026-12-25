import { QRCodeSVG } from 'qrcode.react';
import { Award, CheckCircle2, Copy, ShieldAlert, Sparkles } from 'lucide-react';
import { useState } from 'react';
import logoUrl from '../assets/logo.jpg';
import type { PublicMember } from '../types/loyalty';
import { buildMemberCardUrl } from '../utils/brand';
import { formatDateShort, formatPoints, getCategoryStyle } from '../utils/format';

interface DigitalLoyaltyCardProps {
  member: PublicMember;
  showQrActions?: boolean;
  compact?: boolean;
}

export function DigitalLoyaltyCard({
  member,
  showQrActions = true,
  compact = false,
}: DigitalLoyaltyCardProps) {
  const [copied, setCopied] = useState(false);
  const qrUrl = buildMemberCardUrl(member.MemberID);
  const style = getCategoryStyle(member.Category);
  const isSuspended = member.Status === 'Suspended';

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(qrUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard fallback ignored
    }
  };

  return (
    <div className="w-full">
      <div
        className={`relative overflow-hidden rounded-3xl card-shimmer text-white shadow-premium border border-gold-500/35 ${
          compact ? 'p-5' : 'p-6 sm:p-8'
        }`}
      >
        {/* Subtle decorative metallic border stripe */}
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${style.cardAccent}`}
        />

        {/* Soft geometric rings */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full border border-gold-400/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 h-60 w-60 rounded-full border border-royal-500/20"
        />

        {/* Header Row */}
        <div className="relative flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={logoUrl}
              alt="SUPER SPEED XEROX logo"
              className="h-12 w-12 rounded-full border-2 border-gold-400/80 bg-white object-cover shadow-md sm:h-14 sm:w-14"
            />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">
                Loyalty Privilege Card
              </p>
              <h3 className="text-base font-extrabold tracking-tight text-white sm:text-xl">
                SUPER SPEED XEROX
              </h3>
              <p className="text-xs text-slate-300">Thiruvarur • Tamil Nadu</p>
            </div>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider shadow-sm ${
              member.Category.toLowerCase() === 'vip'
                ? 'border-gold-400/60 bg-gold-500/20 text-gold-200'
                : member.Category.toLowerCase() === 'platinum'
                ? 'border-purple-300/60 bg-royal-600/40 text-purple-100'
                : member.Category.toLowerCase() === 'gold'
                ? 'border-gold-300/70 bg-gold-500/25 text-gold-100'
                : 'border-slate-300/40 bg-white/10 text-slate-100'
            }`}
          >
            <Award className="h-3.5 w-3.5" />
            {member.Category}
          </span>
        </div>

        {/* Status Warning */}
        {isSuspended && (
          <div className="relative mt-4 flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/20 px-3 py-2 text-xs font-medium text-rose-100">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>This membership card is currently suspended. Please contact our store.</span>
          </div>
        )}

        {/* Main Card Body */}
        <div className="relative mt-6 grid gap-6 sm:grid-cols-[1fr_auto] sm:items-end">
          <div className="space-y-4">
            {/* Smart Chip + Card Number */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className="h-8 w-11 rounded-md border border-gold-300/60 bg-gradient-to-br from-gold-200 via-gold-400 to-gold-600 shadow-inner"
                >
                  <div className="grid h-full w-full grid-cols-3 grid-rows-2 gap-px p-1 opacity-55">
                    <span className="rounded-[1px] border border-navy-900/50" />
                    <span className="rounded-[1px] border border-navy-900/50" />
                    <span className="rounded-[1px] border border-navy-900/50" />
                    <span className="rounded-[1px] border border-navy-900/50" />
                    <span className="rounded-[1px] border border-navy-900/50" />
                    <span className="rounded-[1px] border border-navy-900/50" />
                  </div>
                </div>
                <span className="font-mono text-sm tracking-[0.2em] text-gold-200 sm:text-base">
                  {member.MembershipCard || '---- ---- ---- ----'}
                </span>
              </div>
            </div>

            {/* Member Name & ID */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-300/80">
                  Member Name
                </p>
                <p className="truncate text-lg font-bold tracking-tight text-white sm:text-xl">
                  {member.FullName}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-300/80">
                  Membership ID
                </p>
                <p className="font-mono text-base font-bold tracking-wide text-gold-300 sm:text-lg">
                  {member.MemberID}
                </p>
              </div>
            </div>

            {/* Points Bar */}
            <div className="inline-flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
              <div>
                <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-200">
                  <Sparkles className="h-3 w-3" />
                  Available Points
                </p>
                <p className="text-2xl font-extrabold leading-tight text-white sm:text-3xl">
                  {formatPoints(member.TotalPoints)}
                  <span className="ml-1.5 text-xs font-semibold text-gold-300">PTS</span>
                </p>
              </div>
              <div className="h-8 w-px bg-white/15 hidden sm:block" />
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-300/80">
                  Status
                </p>
                <p
                  className={`mt-0.5 text-xs font-bold uppercase tracking-wider ${
                    isSuspended ? 'text-rose-300' : 'text-emerald-300'
                  }`}
                >
                  {member.Status}
                </p>
                <p className="text-[11px] text-slate-300">
                  Joined {formatDateShort(member.CreatedAt)}
                </p>
              </div>
            </div>
          </div>

          {/* QR Code Panel */}
          <div className="flex flex-col items-center rounded-2xl border border-gold-300/40 bg-white p-3 text-navy-900 shadow-lg sm:w-[144px]">
            <QRCodeSVG
              value={qrUrl}
              size={compact ? 96 : 112}
              level="M"
              includeMargin={false}
              bgColor="#FFFFFF"
              fgColor="#0B132B"
            />
            <p className="mt-2 text-center text-[10px] font-bold uppercase tracking-wider text-navy-800">
              Scan to Verify
            </p>
            <p className="text-center font-mono text-[10px] text-slate-500">{member.MemberID}</p>
          </div>
        </div>
      </div>

      {/* Safe QR Link Controls */}
      {showQrActions && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-royal-100 bg-white px-4 py-3 text-xs text-slate-600 shadow-sm">
          <p className="max-w-lg">
            <span className="font-semibold text-navy-900">Privacy protected QR:</span> Contains
            only your safe public lookup link—never your phone number, email, or address.
          </p>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-lg border border-navy-200 bg-royal-50 px-3 py-1.5 font-semibold text-royal-800 transition hover:bg-royal-100"
          >
            {copied ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Link Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Card Link
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
