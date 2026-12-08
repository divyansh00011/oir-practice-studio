# Candidate profiles and cloud sync

GitHub Pages hosts the interface. It is not a database. The profile page runs locally immediately; cloud controls remain disabled until a dedicated backend is configured.

## Administrator setup

1. Provision a dedicated Supabase project. Apply `profile-schema.sql` in SQL Editor. Confirm RLS is enabled; no anonymous role has data access. Test with two different authenticated users: each must be unable to select, update or delete the other's rows.
2. Enable email OTP and configure the email template to contain the one-time code ({{ .Token }}), not a password. Set the official GitHub Pages URL as Site URL. Configure a production SMTP sender and reasonable authentication rate limits; test sign-in and sign-out on two devices. Check current provider terms, age/consent requirements, school data policy and applicable law before onboarding students. Guest practice must remain available.
3. Update `profile-cloud-config.js` with the project HTTPS URL and public publishable key. Do not use a secret or service-role key. Never commit database credentials, student emails, or results.
4. Users can opt in to cloud upload of their own completed practice records, then restore records on another device. Upload is manual; no silent transfer. In-progress timed drafts and PIQ data are not uploaded. Each browser is intended for one candidate at a time; sign out and clear account-linked history before another candidate uses it.
5. Run two-account isolation tests, merge/restore tests, network interruption tests, and a deletion test before publishing a working cloud feature. The local profile remains usable without setup.

## Data
Completed OIR attempts, general practice response archives, and summaries. Optional local nickname. Only the user's own account may access its rows. No public leaderboard. Existing local records are not deleted or uploaded automatically. Users can export their own backup, delete cloud copies and clear local records. A school administrator with database privileges can technically access the database; establish access and retention policies. This is not end-to-end encryption. Avoid entering addresses, identity details, school records or sensitive personal information into practice responses.
