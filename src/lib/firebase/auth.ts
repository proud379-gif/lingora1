"use client";

import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc, deleteDoc } from "firebase/firestore";
import {
  getFirebaseClient,
  getFirebaseClientAsync,
  hasFirebaseConfigAsync,
  isFirebaseClientConfigured,
} from "./client";
import { isSuperAdminEmail } from "@/lib/auth/super-admin";
import type { AdventureLanguageTrack } from "@/lib/adventure/paths";
import type { AdventureStoreState } from "@/lib/adventure/progress";
import type { UserProfile } from "@/types/lingora";

const REDIRECT_PENDING_KEY = "lingora_google_redirect_pending";

export function isInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return /Instagram|FBAN|FBAV|FB_IAB|Line\/|MicroMessenger|BytedanceWebview|musical_ly|TikTok|Snapchat|Twitter|wv\)/i.test(
    ua
  );
}

function setRedirectPending(pending: boolean) {
  try {
    if (typeof window === "undefined") return;
    if (pending) {
      window.sessionStorage.setItem(REDIRECT_PENDING_KEY, "1");
    } else {
      window.sessionStorage.removeItem(REDIRECT_PENDING_KEY);
    }
  } catch {
    // Ignore storage errors in private mode
  }
}

function isRedirectPending(): boolean {
  try {
    if (typeof window === "undefined") return false;
    return window.sessionStorage.getItem(REDIRECT_PENDING_KEY) === "1";
  } catch {
    return false;
  }
}

export function mapFirebaseAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || "";
  const msg = error instanceof Error ? error.message : "";

  if (msg === "FIREBASE_NOT_CONFIGURED") {
    return "Firebase Authentication is not configured yet. Please add NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, NEXT_PUBLIC_FIREBASE_PROJECT_ID, and NEXT_PUBLIC_FIREBASE_APP_ID in .env.local and enable Google Sign-In in Firebase Console.";
  }
  if (msg === "SESSION_TIMEOUT") {
    return "การเชื่อมต่อใช้เวลานานเกินไป กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองเข้าสู่ระบบอีกครั้ง";
  }
  if (code === "auth/invalid-api-key") {
    return "Invalid Firebase API key. Verify NEXT_PUBLIC_FIREBASE_API_KEY in .env.local.";
  }
  if (code === "auth/popup-closed-by-user" || code === "auth/user-cancelled") {
    return "ปิดหน้าต่างเข้าสู่ระบบ Google ก่อนเลือกบัญชี กรุณากดลองใหม่อีกครั้ง";
  }
  if (code === "auth/cancelled-popup-request") {
    return "มีคำขอเข้าสู่ระบบซ้อนกัน กรุณากดปุ่มเพียงครั้งเดียว";
  }
  if (code === "auth/popup-blocked") {
    return "เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป กรุณาอนุญาตป๊อปอัปหรือเปิดใน Chrome/Safari";
  }
  if (code === "auth/unauthorized-domain") {
    return "โดเมนนี้ยังไม่ได้เพิ่มใน Firebase Console → Authentication → Settings → Authorized domains";
  }
  if (code === "auth/operation-not-allowed") {
    return "Google Sign-In is disabled in Firebase Console. Enable Google under Authentication → Sign-in method.";
  }
  if (code === "auth/network-request-failed") {
    return "เชื่อมต่อ Google Authentication ไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่";
  }
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
    return "อีเมลหรือรหัสผ่านไม่ถูกต้อง";
  }
  if (code === "auth/too-many-requests") {
    return "ลองเข้าสู่ระบบหลายครั้งเกินไป กรุณารอสักครู่แล้วลองใหม่";
  }
  if (code === "auth/account-exists-with-different-credential") {
    return "อีเมลนี้ถูกใช้กับวิธีเข้าสู่ระบบอื่นแล้ว กรุณาใช้วิธีเดิมที่เคยสมัคร";
  }
  if (code === "auth/email-already-in-use") {
    return "อีเมลนี้ถูกสมัครใช้งานแล้ว กรุณาเข้าสู่ระบบแทน";
  }
  return msg || "Google sign-in failed. Please try again.";
}

export async function syncFirestoreUserProfile(firebaseUser: FirebaseUser): Promise<{
  role: "admin" | "learner";
  isAdmin: boolean;
}> {
  const { db } = await getFirebaseClientAsync();
  const userRef = doc(db, "users", firebaseUser.uid);
  const existing = await getDoc(userRef);
  const existingData = existing.exists() ? existing.data() : null;
  const shouldBeAdmin =
    isSuperAdminEmail(firebaseUser.email) ||
    existingData?.role === "admin" ||
    existingData?.isAdmin === true;
  const nextRole: "admin" | "learner" = shouldBeAdmin ? "admin" : "learner";

  if (!existing.exists()) {
    try {
      await setDoc(userRef, {
        uid: firebaseUser.uid,
        email: firebaseUser.email?.toLowerCase() || "",
        displayName: firebaseUser.displayName || "Lingora Learner",
        photoURL: firebaseUser.photoURL || null,
        provider: "google",
        role: nextRole,
        isAdmin: shouldBeAdmin,
        onboardingCompleted: false,
        totalXp: 0,
        currentStreak: 0,
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });
    } catch {
      // Fallback if deployed Firestore rules only permit role: 'learner' before user publishes updated rules
      await setDoc(userRef, {
        uid: firebaseUser.uid,
        email: firebaseUser.email?.toLowerCase() || "",
        displayName: firebaseUser.displayName || "Lingora Learner",
        photoURL: firebaseUser.photoURL || null,
        provider: "google",
        role: "learner",
        onboardingCompleted: false,
        totalXp: 0,
        currentStreak: 0,
        createdAt: serverTimestamp(),
        lastLoginAt: serverTimestamp(),
      });
    }
  } else {
    try {
      await setDoc(
        userRef,
        {
          email: firebaseUser.email?.toLowerCase() || existingData?.email || "",
          displayName: firebaseUser.displayName || existingData?.displayName || "Lingora Learner",
          photoURL: existingData?.photoURL ?? firebaseUser.photoURL ?? null,
          role: nextRole,
          isAdmin: shouldBeAdmin,
          lastLoginAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch {
      // Fallback when existing deployed Firestore rules block role/isAdmin update
      await setDoc(
        userRef,
        {
          email: firebaseUser.email?.toLowerCase() || existingData?.email || "",
          displayName: firebaseUser.displayName || existingData?.displayName || "Lingora Learner",
          photoURL: existingData?.photoURL ?? firebaseUser.photoURL ?? null,
          lastLoginAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  }

  return { role: nextRole, isAdmin: shouldBeAdmin };
}

export async function ensureSuperAdminAndResolveFirebaseState(): Promise<{
  signedIn: boolean;
  email: string | null;
  uid: string | null;
  firestoreIsAdmin: boolean;
  freshBackendUser: UserProfile | null;
}> {
  try {
    if (!(await hasFirebaseConfigAsync())) {
      return {
        signedIn: false,
        email: null,
        uid: null,
        firestoreIsAdmin: false,
        freshBackendUser: null,
      };
    }

    const { auth, db } = await getFirebaseClientAsync();
    if (typeof auth.authStateReady === "function") {
      await auth.authStateReady();
    }
    const fbUser = auth.currentUser;
    if (!fbUser) {
      return {
        signedIn: false,
        email: null,
        uid: null,
        firestoreIsAdmin: false,
        freshBackendUser: null,
      };
    }

    let firestoreIsAdmin = isSuperAdminEmail(fbUser.email);
    try {
      const synced = await syncFirestoreUserProfile(fbUser);
      if (synced.isAdmin) firestoreIsAdmin = true;
      const snap = await getDoc(doc(db, "users", fbUser.uid));
      if (snap.exists()) {
        const d = snap.data();
        if (d.role === "admin" || d.isAdmin === true) {
          firestoreIsAdmin = true;
        }
      }
    } catch {
      // Non-fatal if offline or Firestore rules pending
    }

    let freshBackendUser: UserProfile | null = null;
    try {
      const idToken = await fbUser.getIdToken(false);
      const res = await fetch("/api/auth/firebase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.user) freshBackendUser = json.user as UserProfile;
      }
    } catch {
      // Ignore network hiccup
    }

    return {
      signedIn: true,
      email: fbUser.email?.toLowerCase() || null,
      uid: fbUser.uid,
      firestoreIsAdmin,
      freshBackendUser,
    };
  } catch {
    return {
      signedIn: false,
      email: null,
      uid: null,
      firestoreIsAdmin: false,
      freshBackendUser: null,
    };
  }
}

export async function syncUserRoleInFirestore(
  firebaseUid: string | null | undefined,
  nextRole: "admin" | "learner"
): Promise<boolean> {
  if (!firebaseUid || !isFirebaseClientConfigured() || typeof window === "undefined") {
    return false;
  }
  try {
    const { auth, db } = await getFirebaseClientAsync();
    if (typeof auth.authStateReady === "function") {
      await auth.authStateReady();
    }
    if (!auth.currentUser) return false;
    await setDoc(
      doc(db, "users", firebaseUid),
      {
        uid: firebaseUid,
        role: nextRole,
        isAdmin: nextRole === "admin",
        lastSyncedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch {
    return false;
  }
}

async function exchangeFirebaseSession(firebaseUser: FirebaseUser): Promise<UserProfile> {
  // Fast path: create the verified HttpOnly backend session immediately using the current ID token.
  // Never block login behind slow/offline mobile Firestore reads/writes.
  const idToken = await firebaseUser.getIdToken(false);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch("/api/auth/firebase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
      body: JSON.stringify({ idToken, restoreFromCloud: true, forceCloudRestore: true }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.user) {
      throw new Error(data.error || "Unable to establish LINGORA session.");
    }

    // Sync Firestore user doc in background without delaying redirect into the app
    syncFirestoreUserProfile(firebaseUser).catch(() => {});

    return data.user as UserProfile;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("SESSION_TIMEOUT");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function signInWithGoogleFirebase(): Promise<{
  status: "signed_in" | "redirected";
  user?: UserProfile;
}> {
  const { auth, googleProvider } = await getFirebaseClientAsync();

  // Try signInWithPopup FIRST on desktop, Android Chrome, and iOS Safari.
  // Modern browsers' third-party storage partitioning frequently breaks cross-origin signInWithRedirect
  // on firebaseapp.com, whereas popup triggered directly inside the user tap succeeds reliably.
  try {
    const credential = await signInWithPopup(auth, googleProvider);
    setRedirectPending(false);
    const user = await exchangeFirebaseSession(credential.user);
    return { status: "signed_in", user };
  } catch (err) {
    const code = (err as { code?: string })?.code || "";
    if (
      code === "auth/popup-blocked" ||
      code === "auth/operation-not-supported-in-this-environment"
    ) {
      setRedirectPending(true);
      await signInWithRedirect(auth, googleProvider);
      return { status: "redirected" };
    }
    throw err;
  }
}

export async function completeGoogleRedirectLogin(): Promise<UserProfile | null> {
  const pendingBefore = isRedirectPending();
  try {
    const { auth } = await getFirebaseClientAsync();
    if (typeof auth.authStateReady === "function") {
      await auth.authStateReady();
    }
    const result = await getRedirectResult(auth);
    if (result?.user) {
      setRedirectPending(false);
      return await exchangeFirebaseSession(result.user);
    }
    // Fallback for iOS/Android browsers where getRedirectResult resolves null after returning
    // even though auth.currentUser was persisted.
    if (pendingBefore && auth.currentUser) {
      setRedirectPending(false);
      return await exchangeFirebaseSession(auth.currentUser);
    }
    if (pendingBefore) {
      setRedirectPending(false);
    }
    return null;
  } catch (err) {
    setRedirectPending(false);
    if (err instanceof Error && err.message === "FIREBASE_NOT_CONFIGURED") {
      return null;
    }
    throw err;
  }
}

export async function signUpWithEmailFirebase(params: {
  fullName: string;
  email: string;
  password: string;
}): Promise<UserProfile> {
  const { auth } = await getFirebaseClientAsync();
  const credential = await createUserWithEmailAndPassword(auth, params.email, params.password);
  await updateProfile(credential.user, { displayName: params.fullName });
  return exchangeFirebaseSession(credential.user);
}

export async function signInWithEmailFirebase(params: {
  email: string;
  password: string;
}): Promise<UserProfile> {
  const { auth } = await getFirebaseClientAsync();
  const credential = await signInWithEmailAndPassword(auth, params.email, params.password);
  return exchangeFirebaseSession(credential.user);
}

export async function resetPasswordFirebase(email: string): Promise<void> {
  const { auth } = await getFirebaseClientAsync();
  await sendPasswordResetEmail(auth, email);
}

export async function signOutFirebaseClient(): Promise<void> {
  if (!isFirebaseClientConfigured()) return;
  try {
    const { auth } = getFirebaseClient();
    await signOut(auth);
  } catch {
    // Ignore client signOut errors when server logout proceeds
  }
}

let restoreSessionInFlight: Promise<UserProfile | null> | null = null;

/**
 * Silently re-establishes the server HttpOnly session cookie using Firebase Auth's
 * persistent IndexedDB session (browserLocalPersistence) across new deployments,
 * container restarts, or expired local cookies.
 */
export async function tryRestoreSessionFromFirebase(): Promise<UserProfile | null> {
  if (typeof window === "undefined") return null;
  if (restoreSessionInFlight) return restoreSessionInFlight;

  restoreSessionInFlight = (async () => {
    try {
      if (!(await hasFirebaseConfigAsync())) return null;
      const { auth } = await getFirebaseClientAsync();
      if (typeof auth.authStateReady === "function") {
        await auth.authStateReady();
      }
      const fbUser = auth.currentUser;
      if (!fbUser) return null;

      const postFirebase = async (forceRefresh: boolean) => {
        const idToken = await fbUser.getIdToken(forceRefresh);
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 10000);
        try {
          const res = await fetch("/api/auth/firebase", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            cache: "no-store",
            signal: controller.signal,
            body: JSON.stringify({ idToken, restoreFromCloud: true }),
          });
          if (!res.ok) return { ok: false as const, status: res.status, user: null };
          const json = (await res.json().catch(() => ({}))) as { user?: UserProfile };
          return { ok: true as const, status: res.status, user: json.user ?? null };
        } finally {
          clearTimeout(timer);
        }
      };

      const first = await postFirebase(false);
      if (first.ok && first.user) return first.user;
      if (first.status === 401) {
        const refreshed = await postFirebase(true);
        if (refreshed.ok && refreshed.user) return refreshed.user;
      }
      return null;
    } catch {
      return null;
    } finally {
      restoreSessionInFlight = null;
    }
  })();

  return restoreSessionInFlight;
}

/**
 * Resolves the current authenticated Lingora user by checking `/api/auth/me`
 * and automatically falling back to Firebase persistent auth restoration if needed.
 */
export async function ensureClientUserSession(): Promise<UserProfile | null> {
  if (typeof window === "undefined") return null;
  try {
    const meRes = await fetch("/api/auth/me", {
      credentials: "same-origin",
      cache: "no-store",
    });
    if (meRes.ok) {
      const data = (await meRes.json().catch(() => ({}))) as { user?: UserProfile | null };
      if (data.user) return data.user;
    }
  } catch {
    // Fall through to Firebase restore attempt
  }
  return tryRestoreSessionFromFirebase();
}

export async function syncProgressToFirestore(
  profile: UserProfile,
  extras?: {
    completedLessonIds?: string[];
    adventureProgress?: AdventureStoreState;
    lastAccuracyPct?: number;
    lastEarnedXp?: number;
    speakingAvgScore?: number | null;
    quickQuizAccuracyPct?: number | null;
    skipSnapshotFetch?: boolean;
  }
): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (!(await hasFirebaseConfigAsync()) && !isFirebaseClientConfigured()) return false;
  try {
    const { auth, db } = await getFirebaseClientAsync();
    if (typeof auth.authStateReady === "function") {
      await auth.authStateReady();
    }
    const fbUser = auth.currentUser;
    if (!fbUser) return false;

    const userRef = doc(db, "users", fbUser.uid);
    const [existingSnapRes, snapshotJsonRes] = await Promise.allSettled([
      getDoc(userRef),
      extras?.skipSnapshotFetch
        ? Promise.resolve(null)
        : fetch("/api/progress/snapshot?compact=1", {
            credentials: "same-origin",
            cache: "no-store",
          }).then(async (r) => {
            if (!r.ok) return null;
            const d = (await r.json().catch(() => ({}))) as { snapshot?: unknown };
            if (!d.snapshot) return null;
            const serialized = JSON.stringify(d.snapshot);
            return serialized.length < 700_000 ? serialized : null;
          }),
    ]);

    const existingSnap =
      existingSnapRes.status === "fulfilled" ? existingSnapRes.value : null;
    const existingData = existingSnap && existingSnap.exists() ? existingSnap.data() : null;
    const cloudSnapshotJson =
      snapshotJsonRes.status === "fulfilled" ? snapshotJsonRes.value : null;

    // Strictly satisfy firestore.rules & bootstrap admin: never overwrite 'admin' back to 'learner'
    const shouldBeAdmin =
      isSuperAdminEmail(fbUser.email || profile.email) ||
      existingData?.role === "admin" ||
      existingData?.isAdmin === true ||
      profile.role === "admin";
    const safeRole: "admin" | "learner" = shouldBeAdmin ? "admin" : "learner";

    const existingCompleted = Array.isArray(existingData?.completedLessonIds)
      ? existingData.completedLessonIds.map(String)
      : [];
    const incomingCompleted = extras?.completedLessonIds ?? [];
    const mergedCompletedIds = Array.from(new Set([...existingCompleted, ...incomingCompleted]));

    const existingAdventure =
      existingData?.adventureProgress && typeof existingData.adventureProgress === "object"
        ? (existingData.adventureProgress as AdventureStoreState)
        : {};
    let mergedAdventure: AdventureStoreState | undefined = undefined;
    if (extras?.adventureProgress || Object.keys(existingAdventure).length > 0) {
      mergedAdventure = { ...existingAdventure };
      if (extras?.adventureProgress) {
        for (const [langCode, incoming] of Object.entries(extras.adventureProgress)) {
          const prev = mergedAdventure[langCode];
          const prevIds = Array.isArray(prev?.completedStageIds) ? prev.completedStageIds : [];
          const nextIds = Array.from(new Set([...prevIds, ...(incoming.completedStageIds || [])]));
          mergedAdventure[langCode] = {
            xp: Math.max(Number(prev?.xp || 0), Number(incoming.xp || 0)),
            completedStageIds: nextIds,
            highestUnlockedStageIndex: Math.max(
              Number(prev?.highestUnlockedStageIndex || 0),
              Number(incoming.highestUnlockedStageIndex || 0)
            ),
            lastPlayedAt: incoming.lastPlayedAt || prev?.lastPlayedAt || null,
          };
        }
      }
    }

    const safeFirestorePhoto =
      profile.avatar_url && /^https?:\/\//i.test(profile.avatar_url) && profile.avatar_url.length <= 2000
        ? profile.avatar_url
        : existingData?.photoURL || fbUser.photoURL || null;

    await setDoc(
      userRef,
      {
        uid: fbUser.uid,
        role: safeRole,
        isAdmin: safeRole === "admin",
        email: (fbUser.email || profile.email || "").toLowerCase(),
        displayName: profile.full_name || fbUser.displayName || "Lingora Learner",
        photoURL: safeFirestorePhoto,
        onboardingCompleted: profile.onboarding_completed,
        preferredInterfaceLanguage: profile.preferred_interface_language,
        activeLanguageId: profile.active_language_id,
        learningLanguages: profile.learning_languages || [],
        activeCefrLevel: profile.active_cefr_level,
        dailyGoalMinutes: profile.daily_goal_minutes,
        totalXp: profile.total_xp,
        weeklyXp: profile.weekly_xp,
        currentStreak: profile.current_streak,
        longestStreak: profile.longest_streak,
        lastActivityDate: profile.last_activity_date,
        ...(mergedCompletedIds.length > 0 ? { completedLessonIds: mergedCompletedIds } : {}),
        ...(mergedAdventure ? { adventureProgress: mergedAdventure } : {}),
        ...(extras?.lastAccuracyPct !== undefined ? { lastAccuracyPct: extras.lastAccuracyPct } : {}),
        ...(extras?.lastEarnedXp !== undefined ? { lastEarnedXp: extras.lastEarnedXp } : {}),
        ...(extras?.speakingAvgScore !== undefined && extras.speakingAvgScore !== null
          ? { speakingAvgScore: extras.speakingAvgScore }
          : {}),
        ...(extras?.quickQuizAccuracyPct !== undefined && extras.quickQuizAccuracyPct !== null
          ? { quickQuizAccuracyPct: extras.quickQuizAccuracyPct }
          : {}),
        ...(cloudSnapshotJson
          ? {
              cloudSnapshotJson,
              cloudSnapshotUpdatedAt: new Date().toISOString(),
            }
          : {}),
        lastSyncedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch {
    return false;
  }
}

export async function loadAdventureProgressFromFirestore(): Promise<AdventureStoreState | null> {
  if (!isFirebaseClientConfigured() || typeof window === "undefined") return null;
  try {
    const { auth, db } = await getFirebaseClientAsync();
    if (typeof auth.authStateReady === "function") {
      await auth.authStateReady();
    }
    const fbUser = auth.currentUser;
    if (!fbUser) return null;
    const snap = await getDoc(doc(db, "users", fbUser.uid));
    if (!snap.exists()) return null;
    const adv = snap.data()?.adventureProgress;
    return adv && typeof adv === "object" ? (adv as AdventureStoreState) : null;
  } catch {
    return null;
  }
}

export async function syncAdventureTrackToFirestore(
  track: AdventureLanguageTrack
): Promise<boolean> {
  if (!isFirebaseClientConfigured() || typeof window === "undefined") return false;
  try {
    const { auth, db } = await getFirebaseClientAsync();
    if (typeof auth.authStateReady === "function") {
      await auth.authStateReady();
    }
    if (!auth.currentUser) return false;
    await setDoc(
      doc(db, "adventure_curriculum", track.code),
      {
        ...track,
        languageCode: track.code,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch {
    return false;
  }
}

export async function deleteAdventureTrackFromFirestore(langCode: string): Promise<boolean> {
  if (!isFirebaseClientConfigured() || typeof window === "undefined") return false;
  try {
    const { auth, db } = await getFirebaseClientAsync();
    if (typeof auth.authStateReady === "function") {
      await auth.authStateReady();
    }
    if (!auth.currentUser) return false;
    await deleteDoc(doc(db, "adventure_curriculum", langCode.toLowerCase()));
    return true;
  } catch {
    return false;
  }
}

export async function loadCustomTracksFromFirestore(): Promise<
  Record<string, AdventureLanguageTrack>
> {
  if (!isFirebaseClientConfigured() || typeof window === "undefined") return {};
  try {
    const { auth, db } = await getFirebaseClientAsync();
    if (typeof auth.authStateReady === "function") {
      await auth.authStateReady();
    }
    if (!auth.currentUser) return {};
    const snap = await getDocs(collection(db, "adventure_curriculum"));
    const out: Record<string, AdventureLanguageTrack> = {};
    snap.forEach((docSnap) => {
      const data = docSnap.data() as AdventureLanguageTrack;
      if (data && typeof data === "object" && Array.isArray(data.units)) {
        const code = String(data.code || docSnap.id).toLowerCase();
        out[code] = { ...data, code, isCustomized: true };
      }
    });
    return out;
  } catch {
    return {};
  }
}
