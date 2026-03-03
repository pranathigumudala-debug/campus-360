import { Platform } from 'react-native';

/**
 * API Configuration
 * Chooses the correct backend URL for web vs mobile.
 *
 * - Web (browser): always use localhost in development so you don't depend on LAN IPs/firewall
 * - Mobile (device/emulator): use EXPO_PUBLIC_API_URL so you can point to your PC's IP
 */

const getAPIUrl = (): string => {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;

  // Web: talk to backend on the same machine via localhost
  if (Platform.OS === 'web') {
    if (__DEV__) {
      return 'http://localhost:5001';
    }
    // In production web, allow overriding via env; otherwise fall back to production API
    return envUrl || 'https://api.campus360.com';
  }

  // Native (Android/iOS): use the env URL (e.g. http://<your-pc-ip>:5001)
  if (envUrl) {
    return envUrl;
  }

  // Sensible dev fallback for emulators if no env is set
  if (__DEV__) {
    // Android emulator default host to reach the dev machine
    return 'http://10.0.2.2:5001';
  }

  // Production fallback
  return 'https://api.campus360.com';
};

export const API_URL = getAPIUrl();

export default API_URL;