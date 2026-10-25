# API connections

`client.js` is the shared REST client used by the application.

Local development loads `REACT_APP_API_URL=http://127.0.0.1:4000` from the committed `main-file/.env.development`. Run the backend on the same PC. To override the address, use `main-file/.env.development.local` and restart the website.

Production builds require a deployed backend address in `REACT_APP_API_URL`. If no API URL is configured, requests fail with an explicit configuration error. These browser-visible settings must never contain private credentials.
