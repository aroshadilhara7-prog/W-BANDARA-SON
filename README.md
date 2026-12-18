# W. BANDARA & SON

**Sinhala-first, mobile-first iron and scrap business management app.**

## Current starter features
- Premium responsive dashboard designed for Android-sized screens.
- Dynamic truck and driver management.
- Daily bill entry with one-bill-per-truck-per-day validation.
- Scrap and bottle items displayed in separate sections on the form and printed bill.
- Editable item names and per-kilogram prices; editable basin/cup prices.
- Daily advances, truck hire, basin/cup quantities, and live settlement calculation.
- Driver debt ledger: opening balances, new debt from daily settlements, optional bill deductions, partial repayments, and event history.
- Driver payment tracking on each bill: paid in full, partially paid, or pending; later payments can be added with a history record.
- Searchable bill history with itemized bill view, print / Save as PDF, and itemized WhatsApp text sharing.
- Monthly summaries and truck-wise reports, including driver payments and outstanding balances.
- JSON backup export and restore.
- Automatic second local backup copy after successful saves, with recovery from that copy if the primary browser record becomes unreadable.
- App updates use a versioned shell cache and do not intentionally clear business records.
- Installable PWA manifest, app icon, and versioned offline shell cache.
- Historical bills preserve item names and unit prices as snapshots.

## Run / deploy
Serve the repository root over HTTPS (or localhost for development). The service worker requires a secure context. The app can then be installed from a supported mobile browser using its Install / Add to Home Screen option.

## Important production limitations
This is still an early client-side version. Business records currently live in the browser's local storage on one device, with a second local recovery copy. This is not a substitute for an external backup: factory reset, clearing site/app storage, device loss, or device failure can still destroy both copies. There is **not yet** a hosted database, sign-in, multi-device sync, automated cloud backup, or a production deployment URL. Export JSON backups regularly and do not use this as the only copy of real business accounts until the hosted database and backup system are completed.

The PWA cache is versioned so a newly deployed app shell can update without intentionally clearing browser local storage. Always test upgrades with a backup before entering real business records.

## Next stages
1. Verify settlement, debt and payment rules with sample daily bills from the business.
2. Add secure authentication, a hosted database, audit trail, and automated backups.
3. Complete data export and migration safeguards.
4. Deploy to an HTTPS host and test Android installation, offline behavior, and safe updates.
