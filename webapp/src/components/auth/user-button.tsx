"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useUserEntitlements } from "@/hooks/use-user-entitlements";
import { GoogleSignInModal } from "./google-sign-in-modal";

export function UserButton({ className }: { className?: string }) {
  const { user, highestPlanTier, isLoading: loading } = useUserEntitlements();
  const [showSignInModal, setShowSignInModal] = useState(false);

  if (loading) {
    return (
      <button
        type="button"
        className={`flex items-center justify-center px-6 py-2.5 bg-transparent border border-orange-500/50 text-orange-500 transition-all duration-300 text-[11px] uppercase tracking-[0.2em] font-mono ${className}`}
      >
        Loading...
      </button>
    );
  }

  if (!user) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowSignInModal(true)}
          className={`flex items-center justify-center px-6 py-2.5 bg-transparent border border-orange-500/50 text-orange-500 hover:text-orange-400 hover:border-orange-400 hover:bg-orange-500/10 transition-all duration-300 text-[11px] uppercase tracking-[0.2em] font-mono relative overflow-hidden group cursor-pointer ${className}`}
        >
          <span className="relative z-10">Sign In</span>
          <div className="absolute inset-0 bg-orange-500/10 translate-y-[100%] group-hover:translate-y-0 transition-transform duration-300" />
        </button>

        <GoogleSignInModal
          isOpen={showSignInModal}
          onClose={() => setShowSignInModal(false)}
          title="Sign In to Quantum Veda"
          description="Access your mission dashboard, registered passes, and member benefits."
        />
      </>
    );
  }

  const firstName = user.displayName ? user.displayName.split(" ")[0] : "USER";

  return (
    <div className="relative flex items-center w-full md:w-auto font-mono">
      <Link
        href="/dashboard"
        className={`flex items-center justify-center gap-2.5 px-4 py-2 bg-black/50 backdrop-blur-md border border-orange-500/50 text-orange-500 hover:text-white hover:border-orange-400 hover:bg-orange-500/20 transition-all duration-300 group ${className}`}
      >
        {user.photoURL && (
          <div className="relative w-7 h-7 rounded-none overflow-hidden border border-orange-500/50 group-hover:border-white/80 transition-colors shrink-0">
            <Image
              src={user.photoURL}
              alt={user.displayName || "User"}
              width={28}
              height={28}
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <span className="text-[11px] uppercase tracking-[0.15em] font-bold group-hover:text-white transition-colors truncate">
          {firstName} • Dashboard
        </span>
        {highestPlanTier && (
          <span className="text-[9px] uppercase tracking-wider px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/40 font-bold hidden sm:inline-block">
            {highestPlanTier.toUpperCase()}
          </span>
        )}
      </Link>
    </div>
  );
}
