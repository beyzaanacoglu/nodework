import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth, initializeAuth } from 'firebase/auth';
import { Database, getDatabase } from 'firebase/database';
import { FirebaseStorage, getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};

/**
 * Returns true if the required Firebase environment variables have been set in `.env`.
 */
export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      firebaseConfig.databaseURL &&
      !firebaseConfig.apiKey.startsWith('your_')
  );
}

function createAuthInstance(firebaseApp: FirebaseApp): Auth {
  if (Platform.OS === 'web') {
    return getAuth(firebaseApp);
  }
  try {
    // Firebase v12/v13 React Native persistence helper exported at runtime via Metro RN entry
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const rnAuth = require('firebase/auth') as {
      getReactNativePersistence?: (storage: typeof AsyncStorage) => unknown;
    };
    if (typeof rnAuth.getReactNativePersistence === 'function') {
      return initializeAuth(firebaseApp, {
        persistence: rnAuth.getReactNativePersistence(AsyncStorage) as never,
      });
    }
    return getAuth(firebaseApp);
  } catch {
    // Already initialized (e.g. Fast Refresh)
    return getAuth(firebaseApp);
  }
}

// Bypass Firebase initialization when `.env` credentials are not configured yet
// so the app boots cleanly into Mock / Demo Telemetry Mode without throwing auth/invalid-api-key.
const configured = isFirebaseConfigured();

const app: FirebaseApp | null = configured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export const firebaseApp: FirebaseApp = app as unknown as FirebaseApp;
export const auth: Auth = (app ? createAuthInstance(app) : null) as unknown as Auth;
export const db: Database = (app ? getDatabase(app) : null) as unknown as Database;
export const storage: FirebaseStorage = (
  app ? getStorage(app) : null
) as unknown as FirebaseStorage;
