"use client";

import React, { useState } from "react";
import { ModalShell } from "@/components/ui/modal-shell";
import { auth, googleProvider, signInWithPopup } from "@/lib/firebase";
import { signInWithRedirect, type User } from "firebase/auth";
import { EmailSignInModal } from "./email-sign-in-modal";

export interface GoogleSignInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (user: User) => void;
  title?: string;
  description?: string;
}

export type AuthState = "idle" | "authenticating" | "cancelled" | "error" | "success";

export interface AuthFeedback {
  status: "cancelled" | "error" | "success";
  title: string;
  message: string;
  showRedirect: boolean;
}

function mapAuthError(code?: string): AuthFeedback {
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return {
        status: "cancelled",
        title: "Sign-in Cancelled",
        message: "Sign-in was cancelled before completion. You can try again at any time.",
        showRedirect: false,
      };

    case "auth/popup-blocked":
      return {
        status: "error",
        title: "Popup Blocked",
        message: "The sign-in popup was blocked by your browser. Please allow popups or use the direct sign-in option below.",
        showRedirect: true,
      };

    case "auth/network-request-failed":
      return {
        status: "error",
        title: "Connection Error",
        message: "Network connection was interrupted. Please check your internet connection and try again.",
        showRedirect: false,
      };

    case "auth/account-exists-with-different-credential":
      return {
        status: "error",
        title: "Account Exists",
        message: "An account already exists with this email address using a different sign-in method. Please use your original sign-in provider.",
        showRedirect: false,
      };

    case "auth/user-disabled":
      return {
        status: "error",
        title: "Account Disabled",
        message: "This account has been disabled. Please reach out to support for assistance.",
        showRedirect: false,
      };

    case "auth/too-many-requests":
      return {
        status: "error",
        title: "Too Many Requests",
        message: "Too many sign-in attempts were detected. Please pause a moment before retrying.",
        showRedirect: false,
      };

    case "auth/timeout":
      return {
        status: "error",
        title: "Request Timed Out",
        message: "The sign-in session timed out. Please try signing in again.",
        showRedirect: false,
      };

    default:
      return {
        status: "error",
        title: "Sign-in Notice",
        message: "Unable to complete sign-in at this moment. Please try again, or use the email and password option below.",
        showRedirect: true,
      };
  }
}

export function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

export function GoogleSignInModal({
  isOpen,
  onClose,
  onSuccess,
  title = "Sign In Required",
  description = "Please sign in to register for events and access your dashboard.",
}: GoogleSignInModalProps) {
  const [authState, setAuthState] = useState<AuthState>("idle");
  const [feedback, setFeedback] = useState<AuthFeedback | null>(null);
  const [showEmailAuth, setShowEmailAuth] = useState(false);

  const isAuthenticating = authState === "authenticating";

  const handleClose = () => {
    if (isAuthenticating) return;
    setFeedback(null);
    setAuthState("idle");
    setShowEmailAuth(false);
    onClose();
  };

  if (showEmailAuth) {
    return (
      <EmailSignInModal
        isOpen={isOpen}
        onClose={handleClose}
        onSuccess={(user) => {
          handleClose();
          if (onSuccess) {
            onSuccess(user);
          }
        }}
        onSwitchToGoogle={() => setShowEmailAuth(false)}
        title={title}
        description={description}
      />
    );
  }

  const handleGoogleSignIn = async () => {
    if (isAuthenticating) return;
    setAuthState("authenticating");
    setFeedback(null);

    // Private diagnostic log for engineers; never prints sensitive keys
    console.debug("[Auth] Initiating Google popup sign-in");

    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        setAuthState("success");
        setTimeout(() => {
          handleClose();
          if (onSuccess) {
            onSuccess(result.user);
          }
        }, 400);
      }
    } catch (error: unknown) {
      const err = error as { code?: string; message?: string };
      const mapped = mapAuthError(err.code);
      setFeedback(mapped);
      setAuthState(mapped.status);

      // Log internally with code only; never dump raw internals to the client
      if (mapped.status === "cancelled") {
        console.debug("[Auth] User cancelled sign-in");
      } else {
        console.warn("[Auth] Sign-in encountered issue:", { code: err.code });
      }
    }
  };

  const handleRedirectSignIn = async () => {
    try {
      setAuthState("authenticating");
      console.debug("[Auth] Initiating redirect sign-in");
      await signInWithRedirect(auth, googleProvider);
    } catch (err: unknown) {
      const e = err as { code?: string };
      const mapped = mapAuthError(e.code);
      setFeedback(mapped);
      setAuthState(mapped.status);
      console.warn("[Auth] Redirect sign-in issue:", { code: e.code });
    }
  };

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={handleClose}
      maxWidthClass="max-w-md"
      ariaLabel={title}
    >
      <div className="relative z-10 flex flex-col items-center text-center p-6 sm:p-8 space-y-5 font-mono">
        <div className="space-y-2">
          <div className="text-[10px] text-[var(--color-plasma-orange)] uppercase tracking-[0.2em] flex items-center justify-center gap-2">
            <span className="w-1.5 h-1.5 bg-[var(--color-plasma-orange)] rounded-none animate-pulse" aria-hidden="true" />
            Sign In
            <span className="w-1.5 h-1.5 bg-[var(--color-plasma-orange)] rounded-none animate-pulse" aria-hidden="true" />
          </div>
          <h2 className="text-lg sm:text-xl font-bold uppercase tracking-widest text-white">
            {title}
          </h2>
        </div>

        <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
          {description}
        </p>

        {/* Live Status Indicators */}
        {authState === "authenticating" && (
          <div
            role="status"
            aria-live="polite"
            className="w-full flex items-center justify-center gap-2.5 py-3 bg-white/[0.04] border border-white/10 text-zinc-300 text-[11px] uppercase tracking-widest"
          >
            <span className="w-3 h-3 border border-white/30 border-t-white animate-spin rounded-none" aria-hidden="true" />
            <span>Connecting to Google...</span>
          </div>
        )}

        {/* Friendly User-Cancelled Notice */}
        {feedback && feedback.status === "cancelled" && (
          <div
            role="status"
            aria-live="polite"
            className="w-full text-left p-3.5 bg-black/90 border border-[var(--color-plasma-orange)]/50 text-amber-200/90 text-xs leading-relaxed space-y-1.5"
          >
            <div className="font-bold uppercase tracking-widest text-[10px] text-[var(--color-plasma-orange)] flex items-center gap-1.5">
              <span>{feedback.title}</span>
            </div>
            <p className="text-zinc-300 text-xs">
              {feedback.message}
            </p>
          </div>
        )}

        {/* Friendly Error Notice */}
        {feedback && feedback.status === "error" && (
          <div
            role="alert"
            aria-live="assertive"
            className="w-full text-left p-3.5 bg-red-950/40 border border-red-500/50 text-red-200 text-xs leading-relaxed space-y-1.5"
          >
            <div className="font-bold uppercase tracking-widest text-[10px] text-red-400 flex items-center gap-1.5">
              <span>{feedback.title}</span>
            </div>
            <p className="text-red-300/90 text-xs">
              {feedback.message}
            </p>
          </div>
        )}

        {/* Success Notice */}
        {authState === "success" && (
          <div
            role="status"
            aria-live="polite"
            className="w-full p-3 bg-emerald-950/30 border border-emerald-500/40 text-emerald-300 text-xs uppercase tracking-widest"
          >
            Signed in successfully. Redirecting...
          </div>
        )}

        <div className="w-full pt-2 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isAuthenticating || authState === "success"}
            aria-busy={isAuthenticating}
            className="flex items-center gap-3 bg-white text-black px-6 py-3 font-bold uppercase tracking-widest text-xs hover:bg-[var(--color-plasma-orange)] hover:text-white transition-colors w-full justify-center disabled:opacity-60 disabled:cursor-not-allowed rounded-none cursor-pointer border border-transparent"
          >
            <GoogleIcon />
            <span>
              {isAuthenticating
                ? "Connecting…"
                : authState === "success"
                ? "Success"
                : feedback?.status === "cancelled" || feedback?.status === "error"
                ? "Retry Sign In"
                : "Sign in with Google"}
            </span>
          </button>

          {feedback?.showRedirect && (
            <button
              type="button"
              onClick={handleRedirectSignIn}
              disabled={isAuthenticating}
              className="flex items-center gap-2 border border-orange-500/60 bg-orange-950/30 text-orange-300 px-4 py-2.5 font-mono uppercase tracking-widest text-[11px] hover:bg-orange-500/20 hover:text-white transition-colors w-full justify-center disabled:opacity-60 rounded-none cursor-pointer"
            >
              <span>Alternative: Direct Sign In</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowEmailAuth(true)}
            className="text-[11px] font-mono uppercase tracking-[0.15em] text-zinc-400 hover:text-white underline underline-offset-4 transition-colors cursor-pointer pt-1"
          >
            Sign in with email & password &rarr;
          </button>

          <button
            type="button"
            onClick={handleClose}
            disabled={isAuthenticating}
            className="text-[10px] text-zinc-500 hover:text-white uppercase tracking-widest transition-colors cursor-pointer disabled:opacity-40 py-1"
          >
            Cancel
          </button>
        </div>

        <div className="text-[9px] text-zinc-600 uppercase tracking-[0.15em]">
          Secure 256-bit encrypted sign in
        </div>
      </div>
    </ModalShell>
  );
}
