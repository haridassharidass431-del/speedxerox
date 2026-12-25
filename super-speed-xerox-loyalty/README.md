# SUPER SPEED XEROX – Loyalty Card Website

A completely independent, production-ready digital Loyalty Card Portal built for **SUPER SPEED XEROX (Thiruvarur)**.

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, Lucide React, `qrcode.react`
- **Backend:** Google Sheets + Google Apps Script (`apps-script/Code.gs`)
- **Hosting:** Vercel (frontend) + Google Apps Script Web App (backend)
- **Brand Details:**
  - Address: Kaveri Super Market - 1st Floor, Medical College Near, Thiruvarur, Tamil Nadu
  - Phone / WhatsApp: `+91 70945 33248` (`https://wa.me/917094533248`)
  - Delivery: Tamil Nadu Muzhuvathum – Door Delivery Available 24/7

---

## Project Structure

```text
super-speed-xerox-loyalty/
├── apps-script/
│   └── Code.gs                  # Complete Google Apps Script backend API
├── public/
│   └── logo.jpg                 # Brand logo favicon
├── src/
│   ├── assets/logo.jpg          # SUPER SPEED XEROX logo
│   ├── components/              # Digital card, QR, dialogs, WhatsApp icon, feedback states
│   ├── hooks/                   # Public config & server-verified admin auth contexts
│   ├── layouts/                 # Customer layout (with bottom nav) & Admin sidebar layout
│   ├── pages/                   # Home, My Card, Leaderboard, Offers, Contact
│   │   └── admin/               # Login, Dashboard, Points Manager, Members, Transactions, Offers, Settings
│   ├── services/api.ts          # Google Apps Script API client
│   ├── types/loyalty.ts         # TypeScript interfaces
│   └── utils/                   # Brand config & formatters
├── .env.example
├── GOOGLE_SHEETS_SETUP.md
├── DEPLOYMENT.md
├── vercel.json
└── package.json
```

---

## Quick Start (Local Development)

```bash
cd super-speed-xerox-loyalty
npm install
cp .env.example .env
# Edit .env and set VITE_GAS_API_URL to your deployed Apps Script Web App /exec URL
npm run dev
```

Build for production:

```bash
npm run build
```

---

## Features

### Customer Website (Read-Only)
- **Home:** Brand logo, hero search, loyalty benefits, configurable membership categories, how it works, services list, phone/WhatsApp/address contact card.
- **My Loyalty Card (`/my-card`):** Lookup by Membership ID or registered 10-digit mobile number. Displays digital card with name, Membership ID, card number, category badge, available points, privacy-safe QR code, and full points history.
- **Leaderboard (`/leaderboard`):** Rank, customer name, category, and total points ONLY. Never exposes private contact details.
- **Offers (`/offers`):** Live active offers with one-tap WhatsApp redemption inquiry.
- **Contact (`/contact`):** Store address, Google Maps link, click-to-call phone number, WhatsApp orders icon, email, and 24/7 Tamil Nadu delivery info.

### Protected Admin Panel (`/admin`)
- Server-side authenticated login (salted 1,000-round iterated SHA-256 hash stored only in Apps Script `PropertiesService`, NOT plain text).
- Dashboard KPIs, category breakdown, and recent transactions.
- **Points Manager:** Fast add/redeem/adjust points interface with presets, confirmation dialogs, and atomic `LockService` protection.
- **Members Management:** Add, edit, search, filter, view QR card, suspend/activate members.
- **Transactions Audit Log:** Filter by member ID and transaction type.
- **Offers Management:** Create, edit, toggle Active/Inactive, delete.
- **Leaderboard & Settings:** Configure leaderboard visibility/title/limit, membership categories & benefits, auto-upgrade guideline flag, and store contact details.

---

## Documentation

- [Google Sheets & Apps Script Setup](./GOOGLE_SHEETS_SETUP.md)
- [Vercel Deployment Guide](./DEPLOYMENT.md)
