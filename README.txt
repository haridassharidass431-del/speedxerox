SUPER SPEED XEROX — SUPABASE SETUP
=================================

The website is configured for this Supabase project:
https://bcipauuycxuqfxaxjpxw.supabase.co
The frontend uses only its publishable key. Do not put a service_role/secret key in app.js.

1. Create/confirm the Supabase project above.
2. Open Supabase Dashboard > SQL Editor > New query.
3. Open supabase_schema.sql in this folder, copy the complete contents into the SQL Editor, and click Run. This creates profiles, admin_users, loyalty_transactions and print_orders, RLS policies, the private print-orders Storage bucket, the signup profile trigger, and the admin points function.
4. In Authentication > Providers, enable Email. Configure email confirmation and SMTP as appropriate for your launch. For local testing, either confirm the email or temporarily disable confirmation in Authentication settings.
5. Serve this folder over localhost or HTTPS (for example, VS Code Live Server). Camera QR scanning requires a secure context (HTTPS or localhost).
6. Register an account, confirm the email if required, then log in. A profile is created automatically. Customers see a unique QR containing their account UUID; its content is only an identifier and grants no access by itself.
7. Make the first admin: in Authentication > Users copy your account UUID. In SQL Editor run:

   insert into public.admin_users(user_id) values ('PASTE-AUTH-USER-UUID');

   Keep this allowlist restricted to trusted shop staff. Admin access is checked in PostgreSQL; hiding the panel in JavaScript is only a user interface behavior.
8. Log out and back in. Admins can search for customers, scan a customer QR, enter the verified purchase amount and a unique receipt reference, view transactions, and manage print orders. Every ₹10 awards 1 point. Reusing a receipt reference is rejected by a unique database constraint.
9. To deploy, host the static files on an HTTPS static host. Configure the site's Authentication > URL Configuration redirect URLs for the deployed domain. Do not add service_role credentials to frontend hosting variables or code.

FEATURES
--------
- Email/password registration, login, logout, persistent sessions and auto-created profiles.
- Customer ID QR code, available points, print order count, complete points history and order history.
- Admin search and camera QR scan (manual UUID entry is available if camera access is unavailable), points issue RPC, transaction history access, order status management, customer count and total points issued.
- Private PDF uploads up to 20 MB with customer-folder policies and expiring signed links for admins.

SECURITY NOTES
--------------
- Profiles and loyalty balances cannot be updated directly from the browser. Points update and transaction insert occur atomically in a SECURITY DEFINER function that checks admin_users.
- Receipt references are globally unique and prevent duplicate awards. Enter the shop's unique receipt or sale ID for each verified purchase.
- Customers can read only their own profile, points transactions, orders and files. Admin privileges come from the admin_users table, not user-editable metadata.
- If you previously ran the old supabase.sql, use a fresh project or have the old objects carefully reviewed before running the new schema. The website now uses print_orders and loyalty_transactions.
- The QR code is a customer identifier, not proof of purchase. Staff must verify the sale before awarding points.
