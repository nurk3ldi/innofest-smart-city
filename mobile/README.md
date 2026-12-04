# Snappo mobile (Expo)

Citizen app (React Native + Expo + TypeScript). Same API as the web app (`docs/API.md`), anonymous `reporter_id` (random UUID in AsyncStorage).

## Structure

```
App.tsx              entry screen
src/config.ts        API_URL (EXPO_PUBLIC_API_URL), city center
src/api/client.ts    all API calls (citizen endpoints), mediaUrl()
src/api/types.ts     types from docs/API.md
src/reporter.ts      getReporterId()
src/theme.ts         palette (same as web/src/styles/tokens.css)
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
