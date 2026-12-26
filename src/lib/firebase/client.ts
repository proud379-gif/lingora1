import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  type Auth,
} from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

export interface FirebasePublicConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

const buildTimeConfig: FirebasePublicConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
};

let runtimeConfig: FirebasePublicConfig | null = isValidConfig(buildTimeConfig)
  ? buildTimeConfig
  : null;

function isValidConfig(cfg: FirebasePublicConfig | null | undefined): cfg is FirebasePublicConfig {
  return Boolean(cfg && cfg.apiKey && cfg.authDomain && cfg.projectId && cfg.appId);
}

export function isFirebaseClientConfigured(): boolean {
  return isValidConfig(runtimeConfig) || isValidConfig(buildTimeConfig);
}

export async function hasFirebaseConfigAsync(): Promise<boolean> {
  if (isFirebaseClientConfigured()) return true;
  try {
    await loadFirebaseClientConfig();
    return true;
  } catch {
    return false;
  }
}

export async function loadFirebaseClientConfig(): Promise<FirebasePublicConfig> {
  if (isValidConfig(runtimeConfig)) return runtimeConfig;
  if (isValidConfig(buildTimeConfig)) {
    runtimeConfig = buildTimeConfig;
    return runtimeConfig;
  }

  const res = await fetch("/api/auth/firebase/config", { cache: "no-store" });
  if (!res.ok) {
    throw new Error("FIREBASE_NOT_CONFIGURED");
  }
  const data = (await res.json()) as {
    configured?: boolean;
    config?: FirebasePublicConfig | null;
  };
  if (!data.configured || !isValidConfig(data.config)) {
    throw new Error("FIREBASE_NOT_CONFIGURED");
  }
  runtimeConfig = data.config;
  return runtimeConfig;
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

function createGoogleProvider(): GoogleAuthProvider {
  const googleProvider = new GoogleAuthProvider();
  googleProvider.addScope("profile");
  googleProvider.addScope("email");
  googleProvider.setCustomParameters({
    prompt: "select_account",
  });
  return googleProvider;
}

export function getFirebaseClient(): {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  googleProvider: GoogleAuthProvider;
} {
  const activeConfig = runtimeConfig || buildTimeConfig;
  if (!isValidConfig(activeConfig)) {
    throw new Error("FIREBASE_NOT_CONFIGURED");
  }

  if (!cachedApp) {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(activeConfig);
  }
  if (!cachedAuth) {
    cachedAuth = getAuth(cachedApp);
    if (typeof window !== "undefined") {
      setPersistence(cachedAuth, browserLocalPersistence).catch(() => {});
    }
  }
  if (!cachedDb) {
    cachedDb = getFirestore(cachedApp);
  }

  return {
    app: cachedApp,
    auth: cachedAuth,
    db: cachedDb,
    googleProvider: createGoogleProvider(),
  };
}

export async function getFirebaseClientAsync() {
  await loadFirebaseClientConfig();
  return getFirebaseClient();
}
