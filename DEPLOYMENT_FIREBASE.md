# Publish the LigTAS website with Firebase Hosting and Cloud Run

The static dashboard uses Firebase Hosting. Its Express API runs separately on
Cloud Run and connects to the existing `ligtas-d7a4c` Firebase project.

## 1. Enable billing for the Google Cloud project

The project is currently on Firebase Spark. Cloud Run requires a linked Google
Cloud billing account. Upgrade the project to Blaze and set a budget alert
before deploying. Use zero minimum instances for the low-cost demo setup.
The backend can scale to zero while idle, so the first request after inactivity
may be slower. Billing is still required, and charges may apply if usage
exceeds the free tier.
## 2. Deploy the API

Create a Cloud Run runtime service account and grant only the Firebase
permissions this API needs: Firestore access (`roles/datastore.user`) and Firebase
Authentication administration (`roles/firebaseauth.admin`). Do not upload the
Firebase Admin JSON key; Cloud Run Application Default Credentials use the
attached service account.

From `F:\Ligtas\ligtas-backend`, build and deploy the included `Dockerfile` to
Cloud Run in a nearby region such as `asia-southeast1`. Configure these runtime
environment variables in Cloud Run:

- `FIREBASE_PROJECT_ID=ligtas-d7a4c`
- `FIREBASE_WEB_API_KEY` = the project's Web API key from Firebase settings
- `CORS_ORIGIN=https://ligtas-d7a4c.web.app,https://ligtas-d7a4c.firebaseapp.com`
- `ENABLE_NOTIFICATION_WORKERS=false`

Set Cloud Run minimum instances to `0` for the low-cost demo setup. The first request after inactivity may be slower. Make the service publicly invokable;
application routes still require Firebase authentication and official roles.
The public `/health` route is only a process health check, not a database check.

## 3. Build and deploy the website

From `F:\Ligtas\ligtas-web`, set the API's deployed HTTPS URL at build time and
create the production bundle:

```powershell
npm --prefix main-file ci
$env:REACT_APP_API_URL="https://YOUR-CLOUD-RUN-SERVICE-URL"
npm --prefix main-file run build
```

Then deploy the configured Firebase Hosting site:

```powershell
firebase deploy --only hosting --project ligtas-d7a4c
```

Firebase Hosting serves the React Router pages over HTTPS. The dashboard uses
the Cloud Run API URL embedded at build time. Rebuild and redeploy Hosting if
the API URL changes.

## Notification delivery

The deployment keeps notification workers disabled. Enable a single worker
only after reviewing the live notification queue, Expo credentials, and push
delivery ownership. That setting can send real messages to residents.

This setup does not edit or seed Firestore records. It publishes the current
application code to the existing Firebase project.
