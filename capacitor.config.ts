import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.raees.player',
  appName: 'Raees Player',
  webDir: 'dist',
  backgroundColor: '#111111',
  android: {
    allowMixedContent: false,
  },
};

export default config;
