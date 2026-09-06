# LigTAS database connection contract

The client is deliberately backend-agnostic. Add `REACT_APP_API_URL` to a
local `.env` file (using `.env.example`) and restart the development server.
Without that setting, every screen continues to show its current placeholder
content and all write actions remain local to the active view.

The REST client sends JSON, includes `Authorization: Bearer <token>` after a
successful login, and accepts either a raw JSON result or `{ "data": ... }`.

| Screen or component | Resource | Expected operations |
| --- | --- | --- |
| Sign-in / access request | `auth/login`, `access-requests` | `POST` |
| Dashboard | `dashboard` | `GET` |
| Reports and report window | `reports`, `reports/:id` | `GET`, `PATCH` |
| Reports analytics | `analytics/reports` | `GET` |
| Alerts | `alerts` | `GET`, `POST` |
| Map monitoring | `map/monitoring` | `GET` |
| Evacuation centers | `evacuation-centers` | `GET`, `POST` |
| User directory and windows | `users`, `users/:email` | `GET`, `POST`, `PATCH`, `DELETE` |
| Audit logs | `audit-logs` | `GET` |
| Notifications | `notifications`, `notifications/preview`, `notifications/:id`, `notifications/read-all` | `GET`, `PATCH` |
| Profile and settings | `profile`, `profile/password`, `settings/backup` | `GET`, `PATCH`, `POST` |
| Support and shared emergency mode | `support`, `emergency-mode` | `GET`, `PATCH` |

For the collection resources, return the same object/array shape currently
used by the relevant page. This makes deployment incremental: placeholders
remain valid until each database endpoint is ready.
