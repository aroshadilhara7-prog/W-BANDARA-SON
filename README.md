# W. BANDARA & SON

**Sinhala-first, mobile-first iron and scrap business management app.**

## Current starter features
- Premium responsive dashboard and daily bill form.
- Dynamic truck and driver management.
- Scrap items and bottle items displayed in separate sections.
- Editable per-kilogram item prices and basin/cup unit prices.
- Daily advances, truck hire, basin/cup values, and live settlement calculation.
- One bill per truck per day validation.
- Driver debt ledger: opening balances, new debt from daily settlements, optional bill deductions, partial payments, and event history.
- Bill history with itemized bill view, print / Save as PDF, and WhatsApp text sharing.
- JSON backup export and restore.
- Installable PWA manifest, app icon, and basic offline shell cache.
- Historical bills store item names and unit prices as snapshots.

## Run / deploy
Serve the repository root over HTTPS (or localhost for development). The service worker requires a secure context. The app can then be installed from a supported mobile browser using its Install / Add to Home Screen option.

## Important production limitations
This is still an early client-side version. Business records currently live in the browser's local storage on one device. There is **not yet** a hosted database, sign-in, multi-device sync, automated cloud backup, or a production deployment URL. Export JSON backups regularly and do not use this as the only copy of real business accounts until the hosted database and backup system are completed.

The PWA cache is versioned so a newly deployed app shell can update without intentionally clearing browser local storage. Always test upgrades with a backup before entering real business records.

## Next stages
1. Verify the settlement and debt rules with sample daily bills from the business.
2. Add secure authentication, a hosted database, audit trail, and automated backups.
3. Add monthly / truck-wise reports and stronger data export.
4. Deploy to an HTTPS host and test Android installation, offline behavior, and safe updates.
