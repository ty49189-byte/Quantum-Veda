"use client";

import React, { useState, useEffect } from "react";
import { ModalShell } from "@/components/ui/modal-shell";
import { auth, signInWithEmailAndPassword, sendPasswordResetEmail } from "@/lib/firebase";
import { type User } from "firebase/auth";

export interface EmailSignInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (user: User) => void;
  onSwitchToGoogle?: () => void;
  title?: string;
  description?: string;
}

function mapEmailAuthError(code?: string): string {
  switch (code) {
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "Invalid email or password combination.";
    case "auth/too-many-requests":
      return "Too many attempts. Please try again later or reset your password.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    default:
      return "Unable to sign in. Please check your credentials and try again.";
  }
}

function EyeIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

const FAILED_ATTEMPTS_STORAGE_KEY = "qv_auth_failed_attempts";
const MAX_CONSECUTIVE_FAILURES = 5;
const FAILURE_WINDOW_MS = 60 * 1000; // 60 seconds
const COOLDOWN_DURATION_SEC = 60; // 60 seconds

interface StoredAttemptData {
  attempts: number[];
  lockUntil?: number;
}

function getStoredAttemptData(): StoredAttemptData {
  if (typeof window === "undefined") {
    return { attempts: [] };
  }
  try {
    const raw = sessionStorage.getItem(FAILED_ATTEMPTS_STORAGE_KEY);
    if (!raw) return { attempts: [] };
    const parsed = JSON.parse(raw);
    return {
      attempts: Array.isArray(parsed?.attempts) ? parsed.attempts : [],
      lockUntil: typeof parsed?.lockUntil === "number" ? parsed.lockUntil : undefined,
    };
  } catch {
    return { attempts: [] };
  }
}

function saveStoredAttemptData(data: StoredAttemptData): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(FAILED_ATTEMPTS_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // sessionStorage quota or security restriction fallback
  }
}

export function EmailSignInModal({
  isOpen,
  onClose,
  onSuccess,
  onSwitchToGoogle,
  title = "Sign In with Email",
  description = "Enter your email and password to access your account and dashboard.",
}: EmailSignInModalProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resetSuccessMessage, setResetSuccessMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0);
  const isCooldown = secondsRemaining > 0;

  // Initialize active cooldown from sessionStorage on modal open
  useEffect(() => {
    if (!isOpen) return;
    const stored = getStoredAttemptData();
    const now = Date.now();
    if (stored.lockUntil && stored.lockUntil > now) {
      const remaining = Math.ceil((stored.lockUntil - now) / 1000);
      setSecondsRemaining(remaining);
    }
  }, [isOpen]);

  // Live countdown timer during active cooldown
  useEffect(() => {
    if (secondsRemaining <= 0) return;

    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          // Unlock and clear stored cooldown
          saveStoredAttemptData({ attempts: [] });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [secondsRemaining]);

  const handleClose = () => {
    if (isSubmitting || isResetting) return;
    setErrorMessage(null);
    setResetSuccessMessage(null);
    setIsSuccess(false);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isSuccess || isCooldown) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setErrorMessage("Please enter your password.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setResetSuccessMessage(null);

    try {
      const result = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      if (result.user) {
        // Reset failed attempts on success
        saveStoredAttemptData({ attempts: [] });
        setSecondsRemaining(0);

        setIsSuccess(true);
        setTimeout(() => {
          handleClose();
          if (onSuccess) {
            onSuccess(result.user);
          }
        }, 400);
      }
    } catch (error: unknown) {
      const err = error as { code?: string; message?: string };
      console.warn("[Auth] Email sign-in failed:", { code: err.code });
      setErrorMessage(mapEmailAuthError(err.code));

      // Client-side brute-force prevention tracking
      const now = Date.now();
      const stored = getStoredAttemptData();
      const recentAttempts = stored.attempts.filter((ts) => now - ts < FAILURE_WINDOW_MS);
      recentAttempts.push(now);

      if (recentAttempts.length >= MAX_CONSECUTIVE_FAILURES) {
        const lockUntil = now + COOLDOWN_DURATION_SEC * 1000;
        saveStoredAttemptData({ attempts: [], lockUntil });
        setSecondsRemaining(COOLDOWN_DURATION_SEC);
      } else {
        saveStoredAttemptData({ attempts: recentAttempts });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    if (isSubmitting || isResetting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage("Please enter your email above to receive password reset instructions.");
      return;
    }

    setIsResetting(true);
    setErrorMessage(null);
    setResetSuccessMessage(null);

    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setResetSuccessMessage(
        "Password reset instructions have been sent. Please check your email inbox."
      );
    } catch (error: unknown) {
      const err = error as { code?: string };
      console.warn("[Auth] Password reset request failed:", { code: err.code });
      if (err.code === "auth/invalid-email") {
        setErrorMessage("Please enter a valid email address.");
      } else if (err.code === "auth/user-not-found") {
        // Enumeration-safe notice: do not reveal whether user exists
        setResetSuccessMessage(
          "If an account exists with this email, password reset instructions have been sent."
        );
      } else if (err.code === "auth/too-many-requests") {
        setErrorMessage("Too many requests. Please pause a moment before retrying.");
      } else {
        setErrorMessage("Unable to send reset email. Please verify your email and try again.");
      }
    } finally {
      setIsResetting(false);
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
            <span
              className="w-1.5 h-1.5 bg-[var(--color-plasma-orange)] rounded-none animate-pulse"
              aria-hidden="true"
            />
            Sign In
            <span
              className="w-1.5 h-1.5 bg-[var(--color-plasma-orange)] rounded-none animate-pulse"
              aria-hidden="true"
            />
          </div>
          <h2 className="text-lg sm:text-xl font-bold uppercase tracking-widest text-white">
            {title}
          </h2>
        </div>

        <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
          {description}
        </p>

        {/* Live Status / Alerts */}
        {isCooldown ? (
          <div
            role="alert"
            aria-live="assertive"
            className="w-full text-left p-3.5 bg-red-950/40 border border-red-500/50 text-red-200 text-xs leading-relaxed space-y-1 rounded-none"
          >
            <div className="font-bold uppercase tracking-widest text-[10px] text-red-400">
              Sign In Cooldown
            </div>
            <p className="text-red-300/90 text-xs">
              Too many attempts. Please wait {secondsRemaining}s before trying again.
            </p>
          </div>
        ) : errorMessage ? (
          <div
            role="alert"
            aria-live="assertive"
            className="w-full text-left p-3.5 bg-red-950/40 border border-red-500/50 text-red-200 text-xs leading-relaxed space-y-1 rounded-none"
          >
            <div className="font-bold uppercase tracking-widest text-[10px] text-red-400">
              Sign In Notice
            </div>
            <p className="text-red-300/90 text-xs">{errorMessage}</p>
          </div>
        ) : null}

        {resetSuccessMessage && (
          <div
            role="status"
            aria-live="polite"
            className="w-full text-left p-3.5 bg-amber-950/30 border border-amber-500/50 text-amber-200 text-xs leading-relaxed space-y-1 rounded-none"
          >
            <div className="font-bold uppercase tracking-widest text-[10px] text-amber-400">
              Password Reset Sent
            </div>
            <p className="text-zinc-300 text-xs">{resetSuccessMessage}</p>
          </div>
        )}

        {isSuccess && (
          <div
            role="status"
            aria-live="polite"
            className="w-full p-3 bg-emerald-950/30 border border-emerald-500/40 text-emerald-300 text-xs uppercase tracking-widest rounded-none text-center"
          >
            Signed in successfully. Redirecting...
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="w-full space-y-4 text-left">
          <div className="space-y-1.5">
            <label
              htmlFor="email-input"
              className="block text-[10px] text-zinc-400 uppercase tracking-widest font-mono"
            >
              Email Address
            </label>
            <input
              id="email-input"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Enter your email address"
              disabled={isSubmitting || isResetting || isSuccess || isCooldown}
              required
              autoComplete="email"
              className="w-full bg-black/80 border border-white/20 focus:border-[var(--color-plasma-orange)] text-white text-xs px-3.5 py-3 font-mono placeholder:text-zinc-600 outline-none rounded-none transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="password-input"
                className="block text-[10px] text-zinc-400 uppercase tracking-widest font-mono"
              >
                Password
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={isSubmitting || isResetting || isSuccess || isCooldown}
                className="text-[10px] text-zinc-400 hover:text-[var(--color-plasma-orange)] uppercase tracking-wider font-mono transition-colors cursor-pointer disabled:opacity-50"
              >
                {isResetting ? "Sending reset..." : "Forgot Password?"}
              </button>
            </div>
            <div className="relative">
              <input
                id="password-input"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="Enter your password"
                disabled={isSubmitting || isResetting || isSuccess || isCooldown}
                required
                autoComplete="current-password"
                className="w-full bg-black/80 border border-white/20 focus:border-[var(--color-plasma-orange)] text-white text-xs pl-3.5 pr-10 py-3 font-mono placeholder:text-zinc-600 outline-none rounded-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white transition-colors cursor-pointer p-1"
              >
                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
          </div>

          <div className="w-full pt-2 flex flex-col items-center gap-3">
            <button
              type="submit"
              disabled={isSubmitting || isResetting || isSuccess || isCooldown}
              aria-busy={isSubmitting}
              className="flex items-center justify-center gap-2.5 bg-white text-black px-6 py-3 font-bold uppercase tracking-widest text-xs hover:bg-[var(--color-plasma-orange)] hover:text-white transition-colors w-full disabled:opacity-60 disabled:cursor-not-allowed rounded-none cursor-pointer border border-transparent"
            >
              {isCooldown ? (
                <span>Too many attempts. Please wait {secondsRemaining}s before trying again.</span>
              ) : isSubmitting ? (
                <>
                  <span
                    className="w-3 h-3 border border-black border-t-transparent animate-spin rounded-none"
                    aria-hidden="true"
                  />
                  <span>Signing in...</span>
                </>
              ) : isSuccess ? (
                <span>Success</span>
              ) : (
                <span>Sign In</span>
              )}
            </button>

            {onSwitchToGoogle && (
              <button
                type="button"
                onClick={() => {
                  if (isSubmitting || isResetting) return;
                  onSwitchToGoogle();
                }}
                disabled={isSubmitting || isResetting}
                className="text-[11px] font-mono uppercase tracking-[0.15em] text-zinc-400 hover:text-white underline underline-offset-4 transition-colors cursor-pointer pt-1 disabled:opacity-40"
              >
                &larr; Back to Google Sign In
              </button>
            )}

            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting || isResetting}
              className="text-[10px] text-zinc-500 hover:text-white uppercase tracking-widest transition-colors cursor-pointer disabled:opacity-40 py-1"
            >
              Cancel
            </button>
          </div>
        </form>

        <div className="text-[9px] text-zinc-600 uppercase tracking-[0.15em]">
          Secure 256-bit encrypted sign in
        </div>
      </div>
    </ModalShell>
  );
}
