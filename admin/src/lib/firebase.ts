import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, type Firestore } from 'firebase/firestore';

const useEmulator = process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATOR === 'true';

const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    (useEmulator ? 'fake-api-key-for-emulator' : ''),
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    (useEmulator ? 'aquapure-demo-local.firebaseapp.com' : ''),
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    (useEmulator ? 'aquapure-demo-local' : ''),
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    (useEmulator ? 'aquapure-demo-local.firebasestorage.app' : ''),
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ||
    (useEmulator ? '123456789012' : ''),
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    (useEmulator ? '1:123456789012:web:aquapurelocal' : ''),
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

const globalForFirebase = globalThis as unknown as {
  __aquapureEmulatorConnected?: boolean;
};

if (isFirebaseConfigured) {
  app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);

  if (
    useEmulator &&
    typeof window !== 'undefined' &&
    !globalForFirebase.__aquapureEmulatorConnected
  ) {
    try {
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(db, '127.0.0.1', 8080);
      globalForFirebase.__aquapureEmulatorConnected = true;
    } catch {
      globalForFirebase.__aquapureEmulatorConnected = true;
    }
  }
}

export { app, auth, db, useEmulator };
