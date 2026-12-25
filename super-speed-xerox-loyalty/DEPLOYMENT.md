# Vercel Deployment Guide

## 1. Prerequisites

- Complete [GOOGLE_SHEETS_SETUP.md](./GOOGLE_SHEETS_SETUP.md) first so you have your live Google Apps Script Web App URL (ending in `/exec`).
- Push the `super-speed-xerox-loyalty` folder to its own GitHub repository (keep it separate from your existing SUPER SPEED XEROX website).

## 2. Deploy on Vercel

1. Go to [Vercel](https://vercel.com) → **Add New → Project**.
2. Import your `super-speed-xerox-loyalty` repository.
3. Verify build settings (auto-detected):
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add **Environment Variables**:
   | Variable | Value |
   | --- | --- |
   | `VITE_GAS_API_URL` | Your Google Apps Script Web App URL (`https://script.google.com/macros/s/.../exec`) |
   | `VITE_PUBLIC_SITE_URL` | Your deployed Vercel URL (e.g., `https://super-speed-xerox-loyalty.vercel.app`) — used inside QR codes |
   | `VITE_BRAND_PHONE` | `7094533248` |
   | `VITE_BRAND_WHATSAPP` | `917094533248` |
   | `VITE_BRAND_EMAIL` | `superspeedxeroxtvr@gmail.com` |
   | `VITE_BRAND_ADDRESS` | `Kaveri Super Market - 1st Floor, Medical College Near, Thiruvarur, Tamil Nadu` |
5. Click **Deploy**.

## 3. SPA Routing & Security Headers

The included `vercel.json` automatically configures:
- React Router fallback rewrite (`/(.*) -> /index.html`) so direct QR code links like `/my-card?id=SSX-2026-0001` and `/admin/login` always work.
- Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).

## 4. Post-Deployment Verification Checklist

1. Visit `/` — confirm logo, address, phone, WhatsApp icon, and categories load.
2. Visit `/admin/login` — sign in with your configured admin username & password.
3. In `/admin/members`, add a real test member (or your own store account).
4. In `/admin/points`, add points and verify the transaction appears in Google Sheets `POINTS_TRANSACTIONS`.
5. Visit `/my-card` and scan the member's QR code with a phone camera to verify it opens the read-only card page with live points.
6. Visit `/leaderboard` — confirm ONLY Rank, Name, Category, and Total Points are shown (no phone/email/address).
7. Remove any temporary test member once verified.
