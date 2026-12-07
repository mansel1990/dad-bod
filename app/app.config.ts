import type { ExpoConfig } from 'expo/config';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;

if (process.env.EAS_BUILD) {
  if (!apiBaseUrl) throw new Error('EXPO_PUBLIC_API_BASE_URL is required');
}

const config: ExpoConfig = {
  name: 'Dad Bod',
  slug: 'dad-bod',
  owner: 'mansel',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  scheme: 'dadbod',
  userInterfaceStyle: 'automatic',
  platforms: ['android'],
  android: {
    package: 'com.sanjay.dadbod',
    softwareKeyboardLayoutMode: 'resize',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#F5B400',
    },
    permissions: ['POST_NOTIFICATIONS', 'SCHEDULE_EXACT_ALARM'],
  },
  plugins: [
    'expo-router',
    'expo-dev-client',
    'expo-secure-store',
    'expo-sqlite',
    'expo-font',
    'expo-status-bar',
    'expo-video',
    [
      'expo-notifications',
      { icon: './assets/notification-icon.png', color: '#F5B400' },
    ],
    [
      'expo-splash-screen',
      { backgroundColor: '#14100C', image: './assets/splash-icon.png', imageWidth: 180 },
    ],
  ],
  extra: {
    apiBaseUrl,
    eas: { projectId: 'ef1e8f86-21ab-4a75-9e5f-6f29326b606b' },
  },
};

export default config;
