import { Clock, Mail, MapPin, Phone, Printer, Truck } from 'lucide-react';
import logoUrl from '../assets/logo.jpg';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { usePublicConfig } from '../hooks/usePublicConfig';
import { STORE_SERVICES, buildWhatsAppLink } from '../utils/brand';
import { formatPhoneDisplay } from '../utils/format';

export function ContactPage() {
  const { config } = usePublicConfig();
  const whatsappUrl = buildWhatsAppLink(
    config.whatsapp,
    'Hello SUPER SPEED XEROX! I would like to place an order or ask about my loyalty card.'
  );
  const mapsQueryUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    config.address
  )}`;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div className="text-center">
        <img
          src={logoUrl}
          alt="SUPER SPEED XEROX"
          className="mx-auto h-20 w-20 rounded-full border-2 border-gold-400 bg-white object-cover shadow-md"
        />
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-navy-900">
          Contact SUPER SPEED XEROX
        </h1>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">
          Visit our Thiruvarur store, call us directly, or send your print & loyalty queries
          on WhatsApp 24/7.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Address & Store Info */}
        <div className="rounded-3xl border border-royal-100 bg-white p-7 shadow-card space-y-6">
          <h2 className="text-xl font-extrabold text-navy-900">Store Details</h2>

          <div className="space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-royal-50 text-royal-800">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Address
                </p>
                <p className="mt-0.5 text-sm font-semibold leading-relaxed text-navy-900">
                  {config.address}
                </p>
                <a
                  href={mapsQueryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block text-xs font-bold text-royal-700 hover:underline"
                >
                  Open in Google Maps →
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-royal-50 text-royal-800">
                <Phone className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Phone Number
                </p>
                <a
                  href={`tel:${config.phone.replace(/\D/g, '')}`}
                  className="mt-0.5 block text-lg font-extrabold text-navy-900 hover:text-royal-800"
                >
                  {formatPhoneDisplay(config.phone)}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <WhatsAppIcon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  WhatsApp Orders
                </p>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-0.5 block text-lg font-extrabold text-emerald-700 hover:underline"
                >
                  {formatPhoneDisplay(config.whatsapp)}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-royal-50 text-royal-800">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Email
                </p>
                <a
                  href={`mailto:${config.email}`}
                  className="mt-0.5 block text-sm font-semibold text-navy-900 hover:text-royal-800"
                >
                  {config.email}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gold-100 text-gold-700">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Hours & Delivery
                </p>
                <p className="mt-0.5 text-sm font-semibold text-navy-900">
                  {config.businessHours}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* WhatsApp CTA + Services Card */}
        <div className="flex flex-col justify-between gap-6 rounded-3xl bg-brand-gradient p-7 text-white shadow-premium">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-gold-500/20 px-3 py-1 text-xs font-bold text-gold-200">
              <Truck className="h-3.5 w-3.5" />
              Tamil Nadu Muzhuvathum • Door Delivery 24/7
            </div>
            <h2 className="text-2xl font-extrabold">Instant WhatsApp Printing & Support</h2>
            <p className="text-sm leading-relaxed text-slate-200">
              Need urgent printouts, exam materials, spiral binding, or want to check your
              loyalty points with our staff? Message us directly on WhatsApp or tap to call.
            </p>

            <div className="pt-2">
              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold-300">
                <Printer className="h-3.5 w-3.5" />
                Our Services
              </p>
              <div className="flex flex-wrap gap-2">
                {STORE_SERVICES.map((svc) => (
                  <span
                    key={svc}
                    className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-semibold text-white"
                  >
                    {svc}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-emerald-600"
            >
              <WhatsAppIcon className="h-5 w-5" />
              WhatsApp Chat
            </a>
            <a
              href={`tel:${config.phone.replace(/\D/g, '')}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gold-gradient px-4 py-3 text-sm font-extrabold text-navy-950 shadow-gold transition hover:brightness-105"
            >
              <Phone className="h-4 w-4" />
              Call {config.phone}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
