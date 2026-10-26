# LigTAS Web

The web application is in `main-file`.

## Balagtas monitoring and report resolution — 26 October 2026

Merge the updated website and backend source into your existing projects and
restart both. Existing environment files and API configuration still apply.
All original on-screen CSS files are retained unchanged.

### Recording resolution time

Submitting or approving a report creates a submission/review interval. An
incident has a resolution interval only after an official marks it resolved.
Open Reports Management, view an approved report, and select **Mark Resolved**
after the reported issue has actually been addressed. The backend saves a
separate resolution timestamp and preserves the earlier review/verification
values. The analytics page then includes the valid interval in its average.
Old records with incomplete timestamps remain Not recorded.

### Water Level — 24-Hour Trend

The chart uses actual verified or resolved report observations from the last
24 hours, filtered by their stored coordinates against the existing 849-point
Balagtas municipal polygon. Reports outside Balagtas, without valid coordinates,
without recognized flood categories, or without usable observation/submission
timestamps are excluded. Official barangay access restrictions remain applied.

Use **Report source** to choose **Flood report depths** (Ankle/Knee/Waist/Chest)
or **Road flooding categories** (None/Gutter Level/Gutter Deep/Knee Level/Above
Knee Level). The scales stay separate. Each hour shows the highest reported
category in that source. Hours without observations remain blank and break the
line; one observation produces a point, not a fabricated day-long curve.
These are reported categories, not measured river heights or inferred metres.
A measured metre chart still requires a genuine water-level gauge feed located
in Balagtas; none has been configured by this update.

### Weather Conditions

The backend calls Open-Meteo for the fixed Balagtas target at
14.8187, 120.9054, with Asia/Manila time and explicit units. It supplies temperature,
condition, humidity, wind, visibility and a trailing 24-hour rain total. Missing
values remain unavailable. Successful weather data is cached for ten minutes;
failed refreshes are labelled and old data expires on the backend. The existing
Refresh dashboard button refreshes reports and weather together.

These are weather-model estimates for a point inside Balagtas, not measurements
from a municipal weather station. The provider's underlying grid cell can
extend beyond the town boundary. The browser location and URL parameters cannot
change the requested location. Attribution and model time are shown on the card.
Source: https://open-meteo.com/en/docs

Validation: 43 backend tests, 53 website tests, 59 mobile service tests and 15
Firestore emulator tests pass (170 total). Mobile TypeScript validation and the
website production build pass; the website retains its existing lint warnings.
Browser checks confirmed municipality filtering, both chart scales, real
resolution status/timestamp recording, analytics updates and weather-outage
handling with isolated fixtures. A live read-only Open-Meteo API request also
succeeded. Live Firebase reports were not modified for tests.

## Reports & Analytics — original layout, backend data

This revision restores the original on-screen `Reports_Analytics.css` and
original analytics helper file exactly. The page keeps the original cards,
columns, panels, chart styles, colors and Export CSV / Export PDF labels.
The new filter and refresh toolbar has been removed.

Update both the website and backend from these ZIPs, then restart both. Local
API configuration still uses the existing `main-file/.env.development` default
or your own local override. No new dependencies are required.

The backend supplies `presentation` inside `GET /analytics/reports`: formatted
metrics, ranking tuples, timing bars, SVG chart coordinates, status proportions,
notes and CSV rows. The page binds those values to the original markup and
refreshes through the existing 15-second polling hook. Error/loading messages
use the existing status line. The page does not fall back to sample numbers.

The page shows all-time report totals and the six-month submission trend ending
in the current Manila month. Report statuses reflect the latest saved state.
Approval rate and the original Approved legend include Verified and Resolved.
Road rankings count submissions by saved road/location, not unique incidents.
Timing values require real saved event timestamps. Evacuation and alert-history
response times remain Not recorded because the report dataset does not measure
them. Records with no submission date remain in all-time totals and are excluded
from time charts.

Export CSV downloads the backend-prepared dataset. Export PDF opens the browser
print dialog; choose Save as PDF. Print-only rules hide navigation without
changing the original on-screen stylesheet.

Validation: 53 website tests and 43 backend tests pass. The production website
build succeeds with existing lint warnings in the original pages. The original
analytics stylesheet and helper were compared byte for byte with the uploaded
source. Browser checks use a local in-memory database, not live Firebase.

## Run locally

Start the LigTAS backend in its own terminal:

```powershell
cd F:\Ligtas\ligtas-backend
npm install
npm run dev
```

In a second terminal, start the website:

```powershell
cd F:\Ligtas\ligtas-web\main-file
npm install
$env:PORT="3001"
npm start
```

Adjust the folder paths to match your checkout. Once compilation finishes, open http://localhost:3001/Login. Keep both terminals open.

The committed `main-file/.env.development` connects local development to `http://127.0.0.1:4000`. A fresh clone does not need a separate API setting. Both servers must run on the same PC for this address to work.

If your backend is elsewhere, set `REACT_APP_API_URL` in `main-file/.env.development.local` and restart the website. Existing `.env.local` overrides also take precedence over the shared setting.

## Production

Set `REACT_APP_API_URL` to your deployed backend address before running `npm run build`. The local development default is not applied to production builds. Frontend environment variables are visible in the browser; do not put passwords, Firebase administrator credentials, or private keys in them.
