# Slot Tracker Mobile (`slot-mobile`)

React Native (CLI `0.86.2`, TypeScript, React Navigation) mobile client for the **Slot Tracker** portfolio and REST API (`/api/v1`).

## Features

- **Authentication & Security**
  - JWT login, logout, and automatic single-flight `401` token refresh (`POST /api/v1/auth/refresh`) with no parallel refresh calls
  - Tokens stored exclusively in native Keychain/Keystore via `react-native-keychain` (never logged)
  - Biometric app lock (`react-native-biometrics`) with automatic lock after inactivity/backgrounding
  - App-switcher privacy overlay (`AppState` cover) and native Android `FLAG_SECURE` screenshot blocking (`ScreenPrivacy` module) when authenticated
  - Zod form validation on Login, Create/Edit Slot, and Monthly Config forms
- **Portfolio & Analytics**
  - **Welcome Screen**: IST greeting, quick portfolio metrics, and shortcuts
  - **Dashboard**: Net profit hero card with privacy eye-toggle, quick actions, 2×2 KPI summary (`Invested`, `Return`, `Profit`, `ROI / Completion`), interactive `CapitalFlowChart`, and latest 10 slots with TDS/Booking statuses
  - **Activity**: Server-side search (`investorName` / `mobileNo`), `All` / `Fix` / `Non-Fix` / `Active` / `Completed` / `Overdue` filters, and FlashList pagination
  - **Slot Details**: Tap-to-call (`tel:`), toggle completion with client-side TDS guard modal, mark TDS/Booking paid or unpaid, and `MonthlyReturnsBreakdown` chart + ledger table
  - **Create / Edit Slot**: Per-slot amounts multiplied by quantity, live ROI & fee summary, native date pickers
  - **Analytics & Monthly Trade Overview**: Portfolio ROI margin, `CapitalFlowChart`, FIX/NON-FIX & status breakdowns, collected fees summary, 60/90/120-day duration table, date-grouped timeline, and editable monthly config (`PUT /api/v1/monthly-configs/:monthKey`)
  - **Settings, Manage Slots & Prospectus**: System/Light/Dark theme switcher, biometric lock toggle, slot search/edit/delete, and Terms & Conditions (Prospectus of Trade)
- **Performance & Battery**
  - `react-native-device-info` monitors battery level, charging state, and Low Power Mode; when `< 20%` (not charging) or in Low Power Mode, looping animations stop, static backgrounds are used, and background refetching is reduced
  - `AppState` and `NetInfo` integration pauses work in background and shows offline states while preserving cached data
  - Respects system Reduce Motion, uses `FlashList`, TanStack Query caching, and memoization

## Configuration

Ensure `.env` exists in `slot-mobile/.env`:

```env
EXPO_PUBLIC_API_URL=http://192.168.31.216:3000
```

- In **debug/test builds**, `android/app/build.gradle` sets `usesCleartextTraffic = "true"` so local HTTP testing works.
- In **production release builds**, `usesCleartextTraffic` defaults to `"false"` and `src/api/client.ts` enforces `https://` for `EXPO_PUBLIC_API_URL` (unless `EXPO_PUBLIC_ALLOW_CLEARTEXT=true` is explicitly set for a local test APK).

## Running on a Connected Device

1. Install dependencies:

   ```bash
   cd slot-mobile
   npm install
   ```

2. Connect your Android phone via USB (with USB debugging enabled) and verify it appears:

   ```bash
   adb devices
   ```

3. Start Metro in one terminal:

   ```bash
   npm start
   ```

4. Build and install directly onto your connected phone in another terminal:

   ```bash
   npm run android
   ```

   *(If multiple devices/emulators are connected, pass `--device <serial>`, or run `adb reverse tcp:3000 tcp:3000` if needed.)*

5. Typecheck & lint:

   ```bash
   npx tsc --noEmit
   npm run lint
   ```

## Building a Standalone Android APK

### Test / LAN Release APK (allows `http://` local backend)

```bash
cd slot-mobile/android
EXPO_PUBLIC_ALLOW_CLEARTEXT=true ./gradlew assembleRelease
```

### Production Release APK (HTTPS enforced)

```bash
cd slot-mobile/android
EXPO_PUBLIC_API_URL=https://your-domain.com EXPO_PUBLIC_ALLOW_CLEARTEXT=false ./gradlew assembleRelease
```

The generated APK is written to:

```text
android/app/build/outputs/apk/release/app-release.apk
```

Install it on your connected device with:

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```
