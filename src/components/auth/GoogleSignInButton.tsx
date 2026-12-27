"use client";

import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Loader2 } from "lucide-react";
import {
  completeGoogleRedirectLogin,
  isInAppBrowser,
  mapFirebaseAuthError,
  signInWithGoogleFirebase,
} from "@/lib/firebase/auth";
import { useI18n } from "@/lib/i18n/translations";

interface GoogleSignInButtonProps {
  onError: (message: string) => void;
  nextPath?: string | null;
}

function resolvePostLoginPath(onboardingCompleted: boolean, nextPath?: string | null): string {
  if (!onboardingCompleted) return "/onboarding";
  if (
    nextPath &&
    nextPath.startsWith("/") &&
    !nextPath.startsWith("//") &&
    !nextPath.startsWith("/\\") &&
    nextPath !== "/login" &&
    nextPath !== "/register"
  ) {
    return nextPath;
  }
  return "/dashboard";
}

export function GoogleSignInButton({ onError, nextPath }: GoogleSignInButtonProps) {
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);
  const [inApp, setInApp] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setInApp(isInAppBrowser());
  }, []);

  // Complete signInWithRedirect automatically when popup-blocked users return to LINGORA
  useEffect(() => {
    let active = true;
    completeGoogleRedirectLogin()
      .then((user) => {
        if (!active || !user) return;
        setLoading(true);
        const dest = resolvePostLoginPath(Boolean(user.onboarding_completed), nextPath);
        window.location.assign(dest);
      })
      .catch((err) => {
        if (!active) return;
        setLoading(false);
        onError(mapFirebaseAuthError(err));
      });
    return () => {
      active = false;
    };
  }, [onError, nextPath]);

  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  }

  async function handleClick() {
    onError("");
    setLoading(true);
    try {
      const result = await signInWithGoogleFirebase();
      if (result.status === "signed_in" && result.user) {
        const dest = resolvePostLoginPath(Boolean(result.user.onboarding_completed), nextPath);
        window.location.assign(dest);
        return;
      }
      // If redirected, browser navigates to Google's official account selection screen
    } catch (err) {
      onError(mapFirebaseAuthError(err));
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2.5">
      {inApp && (
        <div className="rounded-xl border border-brand-amber/40 bg-brand-amberSoft/70 p-3 text-xs text-[#7C4D00] space-y-2">
          <div className="flex items-start gap-2 font-semibold leading-snug">
            <ExternalLink className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>
              คุณกำลังเปิดเว็บในเบราว์เซอร์ของแอป (เช่น Instagram/LINE) Google อาจบล็อกการเข้าสู่ระบบ — แนะนำให้คัดลอกลิงก์ไปเปิดใน Chrome หรือ Safari
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-amber/50 bg-white px-2.5 py-1 text-[11px] font-bold text-[#7C4D00] hover:bg-brand-amberSoft/40"
          >
            {copied ? <Check className="h-3 w-3 text-brand-success" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? "คัดลอกลิงก์แล้ว!" : "คัดลอกลิงก์เว็บ"}</span>
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="group relative flex w-full items-center justify-center gap-3 rounded-xl border border-brand-border bg-white px-4 py-2.5 text-sm font-semibold text-brand-text shadow-sm transition-all duration-150 hover:border-brand-primary/35 hover:bg-brand-primarySoft/35 hover:shadow active:scale-[0.985] focus:outline-none focus:ring-2 focus:ring-brand-primary/25 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin text-brand-primary" />
        ) : (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="shrink-0 transition-transform duration-150 group-hover:scale-105"
          >
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
        )}
        <span>{loading ? t("auth.googleSigningIn") : t("auth.continueWithGoogle")}</span>
      </button>
    </div>
  );
}
