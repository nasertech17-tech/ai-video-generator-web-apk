// Capacitor configuration for packaging ReelCraft as an Android WebView APK.
// Install @capacitor/core and @capacitor/cli before running `npx cap sync android`.
const config = {
  appId: 'com.reelcraft.studio',
  appName: 'ReelCraft',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  // For production APKs, deploy server.ts to HTTPS hosting (e.g. Cloud Run)
  // and point server.url to your live URL so API calls stay authenticated
  // without bundling GEMINI_API_KEY inside the Android package:
  // server: {
  //   url: 'https://your-reelcraft-backend.example.com',
  //   cleartext: false,
  // },
};

export default config;
