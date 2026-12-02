import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  connectAuthEmulator,
  type Auth,
} from 'firebase/auth';
// @ts-ignore - RN persistence helper in firebase/auth
import { getReactNativePersistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  getFirestore,
  connectFirestoreEmulator,
  type Firestore,
} from 'firebase/firestore';
import { Platform } from 'react-native';

const useEmulator = process.env.EXPO_PUBLIC_USE_FIREBASE_EMULATOR === 'true';
const emulatorHost =
  process.env.EXPO_PUBLIC_EMULATOR_HOST ||
  (Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1');

const firebaseConfig = {
  apiKey:
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY ||
    (useEmulator ? 'fake-api-key-for-emulator' : ''),
  authDomain:
    process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    (useEmulator ? 'aquapure-demo-local.firebaseapp.com' : ''),
  projectId:
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ||
    (useEmulator ? 'aquapure-demo-local' : ''),
  storageBucket:
    process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    (useEmulator ? 'aquapure-demo-local.firebasestorage.app' : ''),
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
    (useEmulator ? '123456789012' : ''),
  appId:
    process.env.EXPO_PUBLIC_FIREBASE_APP_ID ||
    (useEmulator ? '1:123456789012:web:aquapurelocal' : ''),
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let emulatorsConnected = false;

if (isFirebaseConfigured) {
  const isNew = getApps().length === 0;
  app = isNew ? initializeApp(firebaseConfig) : getApp();

  if (isNew) {
    try {
      auth =
        typeof getReactNativePersistence === 'function'
          ? initializeAuth(app, {
              persistence: getReactNativePersistence(AsyncStorage),
            })
          : getAuth(app);
    } catch {
      auth = getAuth(app);
    }
  } else {
    auth = getAuth(app);
  }

  db = getFirestore(app);

  if (useEmulator && !emulatorsConnected) {
    try {
      connectAuthEmulator(auth, `http://${emulatorHost}:9099`, {
        disableWarnings: true,
      });
      connectFirestoreEmulator(db, emulatorHost, 8080);
      emulatorsConnected = true;
    } catch {
      // Ignore hot-reload duplicate connect
    }
  }
}

export { app, auth, db, useEmulator };
