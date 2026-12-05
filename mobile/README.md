# Snappo mobile (Expo)

Citizen app (React Native + Expo + TypeScript), the same citizen flow as the web PWA. **Sign-up is required**: the account owns a `reporter_id`; reports made on the device before sign-in move to the account (`POST /auth/citizen/register|login`, bearer token in SecureStore).

## Structure

```
src/app/                  Expo Router screens
  index.tsx               redirect: signed in → /home, else /welcome
  welcome.tsx, auth.tsx   intro, login / register
  (tabs)/home.tsx         map, «Қала бүгін», nearby issues
  (tabs)/report.tsx       photos (camera/gallery, ≤5, 1600 px JPEG), GPS or typed address, text → AI result
  (tabs)/my.tsx           my issues: search, status filter
  issue/[id].tsx          detail: photos, status, organization, before/after, confirm / dispute fix, timeline
  notifications.tsx       status notifications (polled every 60 s)
  profile.tsx             account, sign out
src/session.tsx           auth state (token, user, reporter_id)
src/api/                  API client + types (docs/API.md)
src/components/           UI kit: glass panels, buttons, fields, chips, header, map
src/theme.ts              palette (web dark glass), Montserrat
```

## Run on a phone (Expo Go)

1. Install **Expo Go** from Google Play / App Store.
2. The phone and the laptop must be on the same Wi-Fi. The server must listen on the LAN, not only on 127.0.0.1:
   ```bash
   cd server && .venv/bin/fastapi dev app/main.py --host 0.0.0.0
   ```
3. Create `mobile/.env` with the laptop's LAN IP (`ip -4 addr`), or the production URL:
   ```
   EXPO_PUBLIC_API_URL=http://<laptop-ip>:8000
   ```
4. Start Expo and scan the QR code with Expo Go (Android) or the Camera app (iOS):
   ```bash
   cd mobile && npx expo start
   ```
   If the phone can't reach the laptop (different networks, hotspot), use `npx expo start --tunnel`.

Changing `.env` needs a restart of `npx expo start` (the value is inlined into the bundle).

## Checks

```bash
npx tsc --noEmit
npx expo-doctor
```
