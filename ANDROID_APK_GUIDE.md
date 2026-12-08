# ReelCraft — Setup & Android APK Packaging Guide

## 1. Local Development & Environment Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Set `GEMINI_API_KEY` in your server environment (or Secrets panel) when ready to switch from **Demo Mode** to **Veo API** (`gemini-omni-1.2-flash`). Never place `GEMINI_API_KEY` in client-side code or `VITE_*` variables.
3. Run the full-stack Express + Vite server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`. Demo Mode works immediately without an API key or Stripe keys.

---

## 2. Direct Mobile Installation (PWA)

ReelCraft is configured with `vite-plugin-pwa`, emitting:
- `/manifest.json` (Web App Manifest with `192x192`, `512x512`, `maskable`, and `apple-touch-icon.png` icons)
- Service Worker (`sw.js`) with offline asset caching and `/api/*` bypass

Open the deployed HTTPS URL in Chrome (Android) or Safari (iOS) and tap **Install App** (or **Share → Add to Home Screen** on iOS).

---

## 3. Packaging as an Android `.apk` with Capacitor

### Prerequisites
- Node.js 20+
- Android Studio (with Android SDK & JDK 17+)

### Step-by-Step Terminal Commands

```bash
# 1. Install Capacitor packages
npm install @capacitor/core @capacitor/cli @capacitor/android

# 2. Initialize Android project (skip if capacitor.config.ts already exists)
npx cap add android

# 3. Build the React production bundle and sync to Android
npm run build
npx cap sync android

# 4. Option A: Open in Android Studio to build/run on device
npx cap open android

# 4. Option B: Build debug APK directly from the terminal
cd android
./gradlew assembleDebug
```

Your installable APK will be output to:
`android/app/build/outputs/apk/debug/app-debug.apk`

> **Important Security Note for APKs**: Deploy `server.ts` to Cloud Run / Render / Railway so `/api/videos/generate` executes on your server. Set `server.url` in `capacitor.config.ts` to your HTTPS deployment URL so `GEMINI_API_KEY` never enters the APK.

---

## 4. Alternative: Android TWA APK with Bubblewrap

If your app is hosted over HTTPS with `/manifest.json`:

```bash
npm install -g @bubblewrap/cli
bubblewrap init --manifest=https://your-deployed-domain.com/manifest.json
bubblewrap build
```
