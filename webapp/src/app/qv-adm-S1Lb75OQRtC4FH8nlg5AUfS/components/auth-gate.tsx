"use client";

import React, { useState } from "react";

interface AuthGateProps {
  apiBase: string;
  onAuthenticated: (adminKey: string) => void;
}

export function AuthGate({ apiBase, onAuthenticated }: AuthGateProps) {
  const [usernameInput, setUsernameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");

    if (!usernameInput.trim() || !passwordInput.trim()) {
      setAuthError("Enter both credentials to proceed.");
      return;
    }

    setIsVerifying(true);

    try {
      const res = await fetch(`${apiBase}/api/admin-auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: usernameInput.trim(),
          password: passwordInput.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Authentication failed: Invalid credentials.");
      }

      const verifiedKey = data.adminKey || "eventupdate@quantumveda";

      // Save 24h session
      sessionStorage.setItem(
        "qv_admin_session",
        JSON.stringify({
          adminKey: verifiedKey,
          exp: Date.now() + 24 * 60 * 60 * 1000,
        })
      );

      setPasswordInput("");
      onAuthenticated(verifiedKey);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "Authentication connection failed";
      setAuthError(errMsg);
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-center items-center p-4 font-mono select-none">
      <div className="w-full max-w-md border border-white/20 p-8 bg-black/60 relative">
        {/* Plasma Orange Corner Accents */}
        <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-[var(--color-plasma-orange)]" />
        <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-[var(--color-plasma-orange)]" />
        <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-[var(--color-plasma-orange)]" />
        <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-[var(--color-plasma-orange)]" />

        <div className="text-center space-y-1 mb-8">
          <h1 className="text-lg font-bold tracking-tight uppercase text-white">
            THE QUANTUM VEDA • ADMIN PORTAL
          </h1>
          <p className="text-[11px] text-zinc-400 uppercase tracking-widest">
            ADMINISTRATIVE ACCESS REQUIRED
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] text-zinc-400 uppercase tracking-wider block font-mono">
              IDENTIFIER
            </label>
            <input
              type="text"
              value={usernameInput}
              onChange={(e) => setUsernameInput(e.target.value)}
              placeholder="Enter identifier..."
              className="w-full bg-black border border-white/20 px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none font-mono"
              autoFocus
              disabled={isVerifying}
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-zinc-400 uppercase tracking-wider block font-mono">
              PASSWORD
            </label>
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Enter password..."
              className="w-full bg-black border border-white/20 px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none font-mono"
              disabled={isVerifying}
            />
          </div>

          {authError && (
            <div className="p-3 bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={isVerifying}
            className="w-full mt-2 bg-white text-black py-2.5 text-xs font-bold uppercase tracking-widest hover:bg-[var(--color-plasma-orange)] hover:text-white transition-colors duration-200 disabled:opacity-50 cursor-pointer rounded-none"
          >
            {isVerifying ? "VERIFYING CREDENTIALS..." : "SIGN IN"}
          </button>
        </form>

        <div className="mt-8 pt-4 border-t border-white/10 text-center">
          <span className="text-[9px] text-zinc-500 uppercase tracking-widest">
            PBKDF2-SHA512 ENCRYPTED GATEWAY • RATE LIMITED
          </span>
        </div>
      </div>
    </div>
  );
}
