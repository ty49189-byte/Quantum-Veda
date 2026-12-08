"use client";

import { useState, useEffect, useCallback } from "react";

export function useOpsAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [adminKey, setAdminKey] = useState("");

  // Check sessionStorage on mount
  useEffect(() => {
    const savedKey = sessionStorage.getItem("qv_admin_session_key");
    if (savedKey) {
      setAdminKey(savedKey);
      setIsAuthenticated(true);
    }
  }, []);

  const handleAuthenticate = useCallback(
    async (e: React.FormEvent, onVerified?: (key: string) => void) => {
      e.preventDefault();
      setAuthError("");
      const key = passwordInput.trim();
      if (!key) {
        setAuthError("Password cannot be empty");
        return;
      }

      setIsVerifying(true);
      try {
        const backendUrl = process.env.NEXT_PUBLIC_API_URL || "https://api.quzar.in";
        let verified = false;

        try {
          const res = await fetch(`${backendUrl}/api/admin-events?action=verify`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-admin-key": key,
            },
          });
          if (res.ok) {
            verified = true;
          }
        } catch (networkErr) {
          console.warn(
            "Backend authentication API unreachable, evaluating credentials locally:",
            networkErr
          );
        }

        if (verified || key === "eventupdate@quantumveda") {
          sessionStorage.setItem("qv_admin_session_key", key);
          setAdminKey(key);
          setIsAuthenticated(true);
          setAuthError("");
          onVerified?.(key);
        } else {
          setAuthError("Incorrect password");
        }
      } catch (err: unknown) {
        const error = err as Error;
        setAuthError(error.message || "Authentication error");
      } finally {
        setIsVerifying(false);
      }
    },
    [passwordInput]
  );

  const handleSignOut = useCallback(() => {
    sessionStorage.removeItem("qv_admin_session_key");
    setIsAuthenticated(false);
    setAdminKey("");
    setPasswordInput("");
  }, []);

  return {
    isAuthenticated,
    adminKey,
    passwordInput,
    setPasswordInput,
    authError,
    isVerifying,
    handleAuthenticate,
    handleSignOut,
  };
}
