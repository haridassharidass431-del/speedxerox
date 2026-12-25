import {
  ArrowRight,
  Award,
  Check,
  Clock,
  CreditCard,
  Gift,
  MapPin,
  Phone,
  Printer,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  Trophy,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import logoUrl from '../assets/logo.jpg';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { usePublicConfig } from '../hooks/usePublicConfig';
import { STORE_SERVICES, buildWhatsAppLink } from '../utils/brand';
import { formatPhoneDisplay } from '../utils/format';

export function HomePage() {
  const { config } = usePublicConfig();
  const navigate = useNavigate();
  const [quickQuery, setQuickQuery] = useState('');

  const whatsappUrl = buildWhatsAppLink(
    config.whatsapp,
    'Hello SUPER SPEED XEROX! I want to join or check my Loyalty Card.'
  );

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    if (trimmed) {
      navigate(`/my-card?id=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/my-card');
    }
  };

  return (
    <div className="space-y-16 pb-10">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-brand-gradient text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gold-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-royal-500/25 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:py-20">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-gold-200 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-gold-300" />
              Official Loyalty Rewards Portal • Thiruvarur
            </div>

            <div className="flex items-center gap-4">
              <img
                src={logoUrl}
                alt="SUPER SPEED XEROX logo"
                className="h-16 w-16 shrink-0 rounded-full border-2 border-gold-400 bg-white object-cover shadow-lg sm:h-20 sm:w-20"
              />
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                  SUPER SPEED <span className="text-gold-gradient">XEROX</span>
                </h1>
                <p className="mt-1 text-sm font-medium text-gold-200 sm:text-base">
                  Earn Points on Every Print, Copy & Binding Order
                </p>
              </div>
            </div>

            <p className="max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
              Welcome to the SUPER SPEED XEROX digital loyalty card program. View your
              membership card, scan-ready QR code, live points balance, and exclusive
              offers—anytime, anywhere.
            </p>

            {/* Quick Member Search Bar */}
            <form
              onSubmit={handleSearch}
              className="flex flex-col gap-2 rounded-2xl border border-white/15 bg-white/10 p-2 backdrop-blur-md sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-royal-700" />
                <input
                  type="text"
                  value={quickQuery}
                  onChange={(e) => setQuickQuery(e.target.value)}
                  placeholder="Enter Membership ID or Mobile Number"
                  aria-label="Membership ID or Mobile Number"
                  className="w-full rounded-xl bg-white/95 py-3 pl-10 pr-4 text-sm font-medium text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-gold-400"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gold-gradient px-6 py-3 text-sm font-extrabold text-navy-950 shadow-gold transition hover:brightness-105"
              >
                <CreditCard className="h-4 w-4" />
                Search Membership
              </button>
            </form>

            {/* Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={`tel:${config.phone.replace(/\D/g, '')}`}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <Phone className="h-4 w-4 text-gold-300" />
                {formatPhoneDisplay(config.phone)}
              </a>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-emerald-600"
              >
                <WhatsAppIcon className="h-4 w-4" />
                WhatsApp Orders
              </a>
              <Link
                to="/offers"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-gold-300 hover:text-gold-200"
              >
                Explore Offers
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Illustrative Membership Card Design Preview */}
          <div className="mx-auto w-full max-w-md lg:max-w-none">
            <div className="rounded-3xl border border-gold-400/40 bg-gradient-to-br from-navy-950 via-royal-900 to-navy-800 p-6 shadow-premium sm:p-7">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={logoUrl}
                    alt=""
                    className="h-11 w-11 rounded-full border-2 border-gold-400 bg-white object-cover"
                  />
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300">
                      Sample Card Design
                    </p>
                    <p className="text-base font-extrabold text-white">SUPER SPEED XEROX</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-gold-300/50 bg-gold-500/20 px-2.5 py-1 text-[11px] font-bold uppercase text-gold-200">
                  <Award className="h-3 w-3" />
                  Gold
                </span>
              </div>

              <div className="mt-6 flex items-center gap-3">
                <div className="h-7 w-10 rounded-md border border-gold-300/60 bg-gradient-to-br from-gold-200 via-gold-400 to-gold-600" />
                <span className="font-mono text-sm tracking-[0.22em] text-gold-200">
                  7094 •••• •••• ••••
                </span>
              </div>

              <div className="mt-6 flex items-end justify-between gap-4 border-t border-white/10 pt-5">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.18em] text-slate-300">
                    Your Digital Pass
                  </p>
                  <p className="mt-0.5 text-lg font-extrabold text-white">
                    Instant Points & QR
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    Search your Membership ID to view your live card
                  </p>
                </div>
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white text-navy-900 shadow-md">
                  <QrCode className="h-10 w-10" />
                </div>
              </div>
            </div>
            <p className="mt-2 text-center text-[11px] text-slate-300/80">
              Preview only — real member cards are fetched live from our secure database.
            </p>
          </div>
        </div>
      </section>

      {/* Services Ribbon (from brand logo) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="rounded-3xl border border-royal-100 bg-white p-5 shadow-card sm:p-6">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-sm font-bold text-navy-900">
              <Printer className="h-4 w-4 text-royal-700" />
              Services Available at SUPER SPEED XEROX
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-3 py-1 text-xs font-bold text-gold-700">
              <Truck className="h-3.5 w-3.5" />
              Tamil Nadu Muzhuvathum • 24/7 Door Delivery
            </span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {STORE_SERVICES.map((service) => (
              <span
                key={service}
                className="rounded-xl border border-royal-100 bg-royal-50/70 px-3.5 py-1.5 text-xs font-semibold text-royal-900"
              >
                {service}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Loyalty Benefits */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-royal-700">
            Why Join
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
            Loyalty Program Benefits
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600">
            Designed for students, medical college scholars, offices, and loyal customers
            across Thiruvarur and Tamil Nadu.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Sparkles,
              title: 'Earn Every Visit',
              desc: 'Collect reward points on eligible Xerox, Print Out, Spiral Binding, and Lamination orders.',
            },
            {
              icon: QrCode,
              title: 'Digital QR Card',
              desc: 'Show your unique mobile card at the counter—no physical card to lose or carry.',
            },
            {
              icon: Gift,
              title: 'Exclusive Offers',
              desc: 'Redeem points for special discounts, exam material bundles, and festive deals.',
            },
            {
              icon: ShieldCheck,
              title: 'Safe & Verified',
              desc: 'Every point update is logged by authorized staff with transparent transaction history.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="rounded-2xl border border-royal-100 bg-white p-6 shadow-card transition hover:border-gold-400/70"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-royal-900 text-gold-300 shadow-sm">
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-bold text-navy-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Membership Categories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-royal-700">
              Configurable Tiers
            </p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
              Membership Categories
            </h2>
          </div>
          <Link
            to="/leaderboard"
            className="inline-flex items-center gap-1.5 rounded-xl border border-royal-200 bg-white px-4 py-2 text-sm font-semibold text-royal-800 hover:bg-royal-50"
          >
            <Trophy className="h-4 w-4 text-gold-600" />
            View Leaderboard
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {config.categories.map((cat) => (
            <div
              key={cat.name}
              className="flex flex-col rounded-2xl border border-royal-100 bg-white p-6 shadow-card"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm"
                  style={{ backgroundColor: cat.color || '#2E1065' }}
                >
                  <Award className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-royal-50 px-2.5 py-1 text-[11px] font-bold text-royal-800">
                  {cat.minPointsHint}
                </span>
              </div>
              <h3 className="mt-4 text-lg font-extrabold text-navy-900">{cat.name}</h3>
              <ul className="mt-4 flex-1 space-y-2.5 text-sm text-slate-600">
                {cat.benefits.map((b) => (
                  <li key={b} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-xs text-slate-500">
          {config.autoUpgradeEnabled
            ? 'Automatic tier guidelines are currently enabled by store management.'
            : 'Category upgrades are reviewed and assigned manually by SUPER SPEED XEROX store admins.'}
        </p>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="rounded-3xl bg-navy-950 px-6 py-12 text-white shadow-premium sm:px-10">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold-300">
              Simple & Transparent
            </p>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
              How the Loyalty Program Works
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Register at Store or WhatsApp',
                desc: 'Share your name and mobile number at SUPER SPEED XEROX Thiruvarur to receive your unique Membership ID.',
              },
              {
                step: '02',
                title: 'Earn Points on Orders',
                desc: 'Our authorized staff credits loyalty points straight to your card after every eligible print, copy, or binding order.',
              },
              {
                step: '03',
                title: 'Track & Redeem Rewards',
                desc: 'Search your ID or scan your QR code to check points, track history, climb the leaderboard, and redeem offers.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gold-gradient text-sm font-extrabold text-navy-950">
                  {item.step}
                </span>
                <h3 className="mt-4 text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-6 rounded-3xl border border-gold-400/40 bg-white p-6 shadow-card md:grid-cols-[1.2fr_0.8fr] md:items-center md:p-8">
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-royal-700">
              Visit or Order Today
            </p>
            <h2 className="text-2xl font-extrabold text-navy-900">
              SUPER SPEED XEROX – Thiruvarur
            </h2>
            <div className="space-y-2 text-sm text-slate-700">
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-royal-700" />
                <span>{config.address}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-royal-700" />
                <a
                  href={`tel:${config.phone.replace(/\D/g, '')}`}
                  className="font-bold text-navy-900 hover:text-royal-800"
                >
                  {formatPhoneDisplay(config.phone)}
                </a>
              </p>
              <p className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-royal-700" />
                <span>{config.businessHours}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row md:flex-col">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <WhatsAppIcon className="h-5 w-5" />
              Chat on WhatsApp ({formatPhoneDisplay(config.whatsapp)})
            </a>
            <a
              href={`tel:${config.phone.replace(/\D/g, '')}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3.5 text-sm font-bold text-gold-300 transition hover:bg-royal-900"
            >
              <Phone className="h-4 w-4" />
              Call Now
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
