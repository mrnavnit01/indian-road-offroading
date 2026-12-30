import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.navnit.indianroadoffroading',
  appName: 'Indian Road Off-Roading',
  webDir: 'dist',
  backgroundColor: '#171a1a',
  android: {
    allowMixedContent: true,
    backgroundColor: '#171a1a',
    captureInput: true,
    webContentsDebuggingEnabled: false
  },
  server: {
    androidScheme: 'https'
  }
};

export default config;
