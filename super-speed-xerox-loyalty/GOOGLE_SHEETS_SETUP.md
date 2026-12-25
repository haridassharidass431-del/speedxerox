# Google Sheets & Apps Script Setup Guide

Follow these steps to set up the backend database and API for **SUPER SPEED XEROX Loyalty Card Website**.

## 1. Create the Google Sheet

1. Open [Google Sheets](https://sheets.google.com) and create a **Blank Spreadsheet**.
2. Name it: `SUPER SPEED XEROX - Loyalty Database`.
3. Click **Extensions → Apps Script**.

## 2. Add `Code.gs`

1. Delete any placeholder code in the editor.
2. Copy the entire contents of `apps-script/Code.gs` from this project and paste it into `Code.gs`.
3. Click **Save** (`Ctrl+S`).

## 3. Run One-Time Initialization (`initializeProject`)

1. In the Apps Script toolbar dropdown (next to **Run**), select **`initializeProject`**.
2. Click **Run**.
3. Google will ask for permissions:
   - Click **Review permissions** → choose your Google account.
   - Click **Advanced → Go to ... (unsafe)** → **Allow**.
4. Confirm in your Google Sheet that these **5 sheets** were automatically created with styled headers:
   - `MEMBERS` (`MemberID, FullName, Phone, Email, Address, MembershipCard, Category, TotalPoints, Status, CreatedAt, UpdatedAt`)
   - `POINTS_TRANSACTIONS` (`TransactionID, MemberID, TransactionType, Points, PreviousBalance, NewBalance, Description, AdminID, CreatedAt`)
   - `ADMINS` (`AdminID, Email, Name, Role, Status`)
   - `OFFERS` (`OfferID, Title, Description, PointsRequired, Status, CreatedAt`)
   - `SETTINGS` (`SettingKey, SettingValue`)

> **No fake customer records** are created by `initializeProject()`. Only default store contact `SETTINGS`, configurable membership categories, and your initial admin account row (`ADM-001`) are created.

## 4. Admin Authentication Setup

- Your initial admin account is stored in **Script Properties** (`PropertiesService`) using a **random salt + 1,000-iteration SHA-256 hash**.
- **No plain-text password** is stored in `Code.gs`, Google Sheets, or the frontend.
- Initial configured username: **`superspeedxerox`** (uses the initial password you requested, pre-hashed inside `Code.gs`).

### How to Change or Add Admin Passwords Later

In the Apps Script editor, add a temporary function, run it once, and then delete it so no password remains in code:

```javascript
function tempChangePassword() {
  setAdminPassword('superspeedxerox', 'YourNewStrongPassword#2026', 'SUPER SPEED XEROX Admin', 'superspeedxeroxtvr@gmail.com', 'Owner');
}
```

To verify configured admin usernames (without showing any hashes), run **`listAdminsSafe`** and open **Execution log**.

To revoke an admin immediately: open the **`ADMINS`** sheet and change their `Status` from `Active` to `Suspended`.

### Security Features Built Into `Code.gs`
- Server-side session token stored in `CacheService` (6-hour expiry).
- Failed login lockout (6 failed attempts → 10-minute cooldown).
- Constant-time hash comparison (`timingSafeEqual_`).
- `LockService.getScriptLock()` on member creation and all point updates.
- Strict prevention of negative balances and duplicate MemberID / card / phone values.
- Public endpoints (`lookupMember`, `getLeaderboard`, `getPublicOffers`) strip `Phone`, `Email`, `Address`, and `AdminID`.
- Spreadsheet formula-injection protection (`=`, `+`, `-`, `@` prefixed with `'`).

## 5. Deploy as Web App

1. In Apps Script, click **Deploy → New deployment**.
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Set:
   - **Description:** `SUPER SPEED XEROX Loyalty API v1`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Click **Deploy**.
5. Copy the **Web app URL** (it ends with `/exec`).
6. Save it as `VITE_GAS_API_URL` in your `.env` file and in Vercel Environment Variables.

## 6. Updating `Code.gs` Later

Whenever you edit `Code.gs`:
1. Save changes.
2. Click **Deploy → Manage deployments → Edit (pencil icon) → Version: New version → Deploy**.
3. This keeps the same `/exec` URL active.
