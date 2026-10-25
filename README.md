# LigTAS Web

The web application is in `main-file`.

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
