# W. BANDARA & SON

Iron and scrap business management app — mobile-first, Sinhala interface.

## Current starter features
- Daily bill entry for each truck, with date and driver.
- Editable truck and driver list.
- Scrap and bottle items in separate sections, priced per kg.
- Editable item prices and basin/cup quantities and prices.
- Automatic daily settlement calculation.
- Saved bill history and printable bill view.
- Installable PWA shell with basic offline asset caching.

## Run locally
Serve this folder over HTTP (service workers require localhost or HTTPS), or deploy it to an HTTPS static host.

## Important data note
This first version saves records in the browser's local storage on the device. It does **not** yet provide cloud sync, multi-device access, automated backups, or server-side authentication. Do not rely on it as the only copy of real business accounts yet. Those features are the next implementation stage before production use.

Historical bill lines store the item name and unit price used when the bill was saved, so later price-list edits do not rewrite saved bill values.

## Next implementation stages
1. Validate the bill/debt rules against real sample bills.
2. Add a secure hosted database, authentication, backups, and data export.
3. Add proper debt/payment ledger and audit history.
4. Configure deployment and safe app updates without deleting business data.
