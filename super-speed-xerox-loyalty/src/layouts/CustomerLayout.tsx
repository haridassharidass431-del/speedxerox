import {
  CreditCard,
  Gift,
  Home,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import logoUrl from '../assets/logo.jpg';
import { usePublicConfig } from '../hooks/usePublicConfig';
import { buildWhatsAppLink } from '../utils/brand';
import { formatPhoneDisplay } from '../utils/format';
import { BackendNotConnectedBanner } from '../components/FeedbackStates';
import { WhatsAppIcon } from '../components/WhatsAppIcon';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/my-card', label: 'My Card', icon: CreditCard, end: false },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy, end: false },
  { to: '/offers', label: 'Offers', icon: Gift, end: false },
  { to: '/contact', label: 'Contact', icon: Phone, end: false },
];

export function CustomerLayout() {
  const { config, backendConnected } = usePublicConfig();
  const whatsappUrl = buildWhatsAppLink(
    config.whatsapp,
    'Hello SUPER SPEED XEROX! I would like to know more about the Loyalty Card program.'
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F6FB] text-navy-900">
      {/* Top Announcement Bar */}
      <div className="bg-navy-950 text-xs text-slate-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <p className="flex items-center gap-1.5 font-medium">
            <MapPin className="h-3.5 w-3.5 text-gold-400" />
            <span className="line-clamp-1">{config.address}</span>
          </p>
          <div className="flex items-center gap-4">
            <a
              href={`tel:${config.phone.replace(/\D/g, '')}`}
              className="inline-flex items-center gap-1.5 font-semibold text-gold-300 hover:text-gold-200"
            >
              <Phone className="h-3.5 w-3.5" />
              {formatPhoneDisplay(config.phone)}
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 font-semibold text-emerald-400 hover:text-emerald-300 sm:inline-flex"
            >
              <WhatsAppIcon className="h-3.5 w-3.5" />
              WhatsApp Orders
            </a>
          </div>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-royal-100/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3 focus:outline-none">
            <img
              src={logoUrl}
              alt="SUPER SPEED XEROX"
              className="h-11 w-11 rounded-full border-2 border-gold-400 object-cover shadow-sm"
            />
            <div className="leading-tight">
              <span className="block text-sm font-extrabold tracking-tight text-navy-900 sm:text-base">
                SUPER SPEED XEROX
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-royal-700">
                Loyalty Rewards • Thiruvarur
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {NAV_ITEMS.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-royal-900 text-gold-300 shadow-sm'
                      : 'text-navy-800 hover:bg-royal-50 hover:text-royal-800'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Header Actions */}
          <div className="flex items-center gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="Chat on WhatsApp"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm transition hover:bg-emerald-700 sm:w-auto sm:gap-1.5 sm:px-3"
            >
              <WhatsAppIcon className="h-4 w-4" />
              <span className="hidden text-xs font-bold sm:inline">WhatsApp</span>
            </a>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl border border-navy-200 bg-navy-900 px-3 py-2 text-xs font-semibold text-gold-300 transition hover:bg-royal-900"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Admin</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Optional Backend Setup Notice */}
      {!backendConnected && (
        <div className="mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6">
          <BackendNotConnectedBanner />
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-8">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="border-t border-gold-500/20 bg-navy-950 pb-24 text-slate-300 md:pb-0">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid gap-10 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-3">
                <img
                  src={logoUrl}
                  alt="SUPER SPEED XEROX"
                  className="h-12 w-12 rounded-full border-2 border-gold-400 object-cover"
                />
                <div>
                  <h3 className="text-lg font-extrabold text-white">{config.brandName}</h3>
                  <p className="text-xs text-gold-300">Official Loyalty Card Portal</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-400">
                Earn loyalty points on Xerox, Print Out, Spiral Binding, Lamination, Exam
                Materials, Online Services, and Courier Orders across Tamil Nadu.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-500/10 px-3 py-1 text-xs font-semibold text-gold-300">
                Tamil Nadu Muzhuvathum Door Delivery • 24/7
              </div>
            </div>

            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-gold-300">
                Quick Links
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                {NAV_ITEMS.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className="text-slate-300 transition hover:text-gold-300"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    to="/admin/login"
                    className="text-slate-300 transition hover:text-gold-300"
                  >
                    Admin Portal
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-bold uppercase tracking-wider text-gold-300">
                Store Address & Contact
              </h4>
              <ul className="mt-4 space-y-3 text-sm">
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold-400" />
                  <span>{config.address}</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-gold-400" />
                  <a
                    href={`tel:${config.phone.replace(/\D/g, '')}`}
                    className="font-semibold text-white hover:text-gold-300"
                  >
                    {formatPhoneDisplay(config.phone)}
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <WhatsAppIcon className="h-4 w-4 shrink-0 text-emerald-400" />
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-emerald-400 hover:text-emerald-300"
                  >
                    WhatsApp: {formatPhoneDisplay(config.whatsapp)}
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-gold-400" />
                  <a href={`mailto:${config.email}`} className="hover:text-gold-300">
                    {config.email}
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
            <p>© {new Date().getFullYear()} SUPER SPEED XEROX, Thiruvarur. All rights reserved.</p>
            <p>Independent Loyalty Card System • Powered by Google Sheets</p>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Quick Action (Desktop & Mobile) */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noreferrer"
        aria-label="Order or contact on WhatsApp"
        className="fixed bottom-20 right-4 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xl ring-4 ring-emerald-500/25 transition hover:bg-emerald-600 md:bottom-6 md:right-6"
      >
        <WhatsAppIcon className="h-7 w-7" />
      </a>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-royal-100 bg-white/95 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold transition ${
                  isActive ? 'text-royal-800' : 'text-slate-500'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-7 w-10 items-center justify-center rounded-full transition ${
                      isActive ? 'bg-royal-100 text-royal-800' : ''
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="truncate">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
