# LIGTAS Monorepo

Consolidated repository for the **LIGTAS** capstone project, preserving the full Git commit history of all three original repositories via `git subtree`.

## Repository Structure

- `ligtas-backend/` — Node.js / TypeScript backend API and Firebase/notification services
- `ligtas-mobile/` — React Native (Expo) mobile application and Firebase Functions
- `ligtas-web/` — React web dashboard (`ligtas-web/main-file/`) and Firebase Hosting config

## Development

Each package is self-contained with its own `package.json`:

```powershell
# Backend
cd ligtas-backend
npm install
npm run dev

# Mobile (Expo)
cd ligtas-mobile
npm install
npx expo start

# Web Dashboard
cd ligtas-web/main-file
npm install
npm run dev
```

## Deployment Notes (Monorepo Paths)

Because each project now lives in a subfolder, point deployment tools to the corresponding directory:

- **Render (`ligtas-backend`)**: Set **Root Directory** to `ligtas-backend` in your Render service settings (and verify the target branch is `main`).
- **Firebase (`ligtas-web` / `ligtas-mobile`)**: Run `firebase deploy` from inside `ligtas-web/` or `ligtas-mobile/`.
- **Expo / EAS (`ligtas-mobile`)**: Run `eas build` from inside `ligtas-mobile/`.

## Viewing File History

All historical commits from the original repos are preserved. To trace a file's history across the monorepo import:

```powershell
git log --follow -- ligtas-backend/src/routes/evacuationCenters.ts
```
