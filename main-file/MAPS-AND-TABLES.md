# Maps and tables

Run the backend from `F:\Ligtas\ligtas-backend` with `npm run build` then `npm start`.
Run the website from this `main-file` directory with `npm ci` then `npm start`.
Set `REACT_APP_API_URL=http://127.0.0.1:4000` in `.env.local` before starting the website.
Use an LGU administrator account. Never commit passwords or Firebase administrator keys.

## Available interactions

- Map Monitoring: drag and zoom the map, search locations, filter layers and review status, click a marker or list item, and fit visible locations. Existing road paths are drawn when recorded. Refresh retrieves current data without continuous Firestore polling.
- Evacuation Centers: search shelters, see actual occupancy totals, view recorded contacts and coordinates on a map. Registration accepts optional latitude/longitude together and validates occupancy/capacity.
- Reports: switch between cards and a sortable table; filter, paginate, open details, export filtered CSV, or print the current view. CSV includes all filtered reports, independent of the displayed page.
- Users: real totals and recorded account status, search/role/status filters, sortable columns, pagination, refresh and filtered CSV. Only the name is editable in the existing account detail form; unsupported fields are read-only.
- Audit Logs: real totals, filters, sorting, refresh and escaped CSV. The backend returns the latest 200 records; this is not a complete historical export.

## Data boundaries

Coordinates are not guessed from names. Unmapped records remain visible in the monitoring list. Map colors indicate record type, not a safe route or verified severity. Review status is shown separately. OpenStreetMap tiles require internet access.

The backend map endpoint includes flood reports and applies barangay scoping to all three collections. Other dashboard pages retain their existing implementation and may still contain sample content.

## Checks

Website: `npm test -- --watchAll=false --runInBand src/data/monitoring.test.js src/Components/ReportTable.test.jsx`, then `npm run build`.

Backend: `npm test`. Map scoping and invalid center input tests use mocks and do not write to the live database.

Live UI checks should use reading, filtering, sorting and opening details. Registering centers, approving reports and deleting accounts change shared data. Notification workers should remain disabled for local development unless delivery testing is intentional.

## Alert targeting and notifications

Alerts Management now uses the interactive map for selecting barangays. Clicking a marker toggles the matching checkbox; select-all and clear keep the map in sync. Approximate barangay reference points are shared with the mobile app and explicitly labeled; they are not flood locations or administrative boundaries.

The notification bell uses `/notifications/inbox`, including the total unread count across the account's delivery records. The preview and full inbox share state. There is no numeric badge at zero; an unavailable indicator is shown when loading fails. Counts refresh when opening the inbox, returning focus to the window, and every 60 seconds while the page is visible. Marking records read refreshes both views after the backend succeeds. The full list shows the newest 100 records; the count covers all unread records.

Inbox reads are scoped to the signed-in user. Legacy records without `read` are unread, and mark-all processes batches of at most 450 writes. The inbox is backed by existing notification deliveries; these changes do not enable notification workers or generate missing deliveries.
