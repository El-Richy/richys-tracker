import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.richys.tracker',
  appName: "Richy's Tracker",
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 0,
      launchAutoHide: false,
      backgroundColor: '#0f0c0a',
      showSpinner: false,
    },
    // La app siempre es oscura: hora y batería en claro.
    SystemBars: {
      style: 'DARK',
    },
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;