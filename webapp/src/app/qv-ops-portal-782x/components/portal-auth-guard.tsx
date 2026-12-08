"use client";

import React from "react";

export interface PortalAuthGuardProps {
  passwordInput: string;
  setPasswordInput: (val: string) => void;
  authError: string;
  isVerifying: boolean;
  onAuthenticate: (e: React.FormEvent) => void;
}

export function PortalAuthGuard({
  passwordInput,
  setPasswordInput,
  authError,
  isVerifying,
  onAuthenticate,
}: PortalAuthGuardProps) {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-center items-center p-4 font-mono select-none">
      <div className="w-full max-w-md border border-white/20 p-8 bg-black/50 backdrop-blur-md relative overflow-hidden">
        {/* Plasma orange corner accents */}
        <div className="absolute top-0 left-0 w-3 h-3 border-t border-l border-[var(--color-plasma-orange)]" />
        <div className="absolute top-0 right-0 w-3 h-3 border-t border-r border-[var(--color-plasma-orange)]" />
        <div className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-[var(--color-plasma-orange)]" />
        <div className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-[var(--color-plasma-orange)]" />

        <div className="text-center space-y-2 mb-8">
          <h1 className="text-2xl font-bold tracking-tight uppercase text-white">
            QV OPERATIONS PORTAL
          </h1>
          <p className="text-xs text-gray-400">
            SECURE ACCESS CLEARANCE REQUIRED
          </p>
        </div>

        <form onSubmit={onAuthenticate} className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] text-gray-400 uppercase tracking-wider block">
              OPERATIONS ACCESS KEY
            </label>
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="ENTER PASSCODE..."
              className="w-full bg-black/60 border border-white/20 px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[var(--color-plasma-orange)] transition-colors placeholder:text-gray-600 font-mono rounded-none"
              autoFocus
            />
          </div>

          {authError && (
            <div className="p-3 bg-red-950/40 border border-red-500/40 text-red-400 text-xs text-center">
              {authError}
            </div>
          )}

          <button
            type="submit"
            disabled={isVerifying}
            className="w-full bg-white text-black py-2.5 text-xs font-bold uppercase tracking-widest hover:bg-[var(--color-plasma-orange)] hover:text-white transition-colors duration-200 disabled:opacity-50 cursor-pointer rounded-none"
          >
            {isVerifying ? "VERIFYING CREDENTIALS..." : "ENTER PORTAL →"}
          </button>
        </form>

        <div className="mt-8 pt-4 border-t border-white/10 text-center">
          <span className="text-[10px] text-gray-400 tracking-wider">
            ALL OPERATIONS LOGGED • SECURITY GATE 782X
          </span>
        </div>
      </div>
    </div>
  );
}
