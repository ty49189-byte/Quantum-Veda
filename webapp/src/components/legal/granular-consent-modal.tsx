"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ModalShell } from "@/components/ui/modal-shell";
import {
  useConsent,
  CONSENT_OPEN_MODAL_EVENT,
  CONSENT_CLOSE_MODAL_EVENT,
  ConsentCategories,
} from "@/lib/consent";

interface GranularConsentModalProps {
  isOpen?: boolean;
  onClose?: () => void;
}

interface ToggleSwitchProps {
  checked: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel: string;
}

function ToggleSwitch({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
}: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => !disabled && onChange?.(!checked)}
      className={`relative inline-flex h-6 w-12 items-center transition-colors focus:outline-none focus:ring-1 focus:ring-[var(--color-plasma-orange)] rounded-none ${
        disabled
          ? "cursor-not-allowed opacity-60 border border-white/20 bg-white/10"
          : checked
          ? "cursor-pointer border border-[var(--color-plasma-orange)] bg-[var(--color-plasma-orange-dim)]"
          : "cursor-pointer border border-white/30 bg-black hover:border-white/60"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform transition-transform rounded-none ${
          checked
            ? "translate-x-6 bg-[var(--color-plasma-orange)] shadow-[0_0_8px_rgba(255,59,31,0.6)]"
            : "translate-x-1 bg-white/40"
        }`}
      />
    </button>
  );
}

export function GranularConsentModal({
  isOpen: controlledIsOpen,
  onClose: controlledOnClose,
}: GranularConsentModalProps = {}) {
  const pathname = usePathname();
  const { consent, saveConsent, acceptAll, acceptEssentialOnly } = useConsent();
  const [internalIsOpen, setInternalIsOpen] = useState(false);

  // Local draft of categories to save when user clicks "Save Preferences"
  const [localCategories, setLocalCategories] = useState<ConsentCategories>({
    essential: true,
    functional: false,
    analytics: false,
    marketing: false,
  });

  const isControlled = typeof controlledIsOpen === "boolean";
  const isOpen = isControlled ? controlledIsOpen : internalIsOpen;

  const handleClose = () => {
    if (isControlled) {
      controlledOnClose?.();
    } else {
      setInternalIsOpen(false);
    }
  };

  // Sync draft state with stored consent whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setLocalCategories({
        essential: true,
        functional: consent.functional,
        analytics: consent.analytics,
        marketing: consent.marketing,
      });
    }
  }, [isOpen, consent]);

  // Global event listeners for opening/closing the modal from anywhere
  useEffect(() => {
    const onOpen = () => setInternalIsOpen(true);
    const onCloseEvent = () => setInternalIsOpen(false);

    window.addEventListener(CONSENT_OPEN_MODAL_EVENT, onOpen);
    window.addEventListener(CONSENT_CLOSE_MODAL_EVENT, onCloseEvent);

    return () => {
      window.removeEventListener(CONSENT_OPEN_MODAL_EVENT, onOpen);
      window.removeEventListener(CONSENT_CLOSE_MODAL_EVENT, onCloseEvent);
    };
  }, []);

  const handleSavePreferences = () => {
    saveConsent(localCategories);
    handleClose();
  };

  const handleAcceptAll = () => {
    acceptAll();
    handleClose();
  };

  const handleEssentialOnly = () => {
    acceptEssentialOnly();
    handleClose();
  };

  if (pathname?.includes("qv-adm")) {
    return null;
  }

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={handleClose}
      maxWidthClass="max-w-2xl"
      ariaLabel="Cookie Preferences"
      className="border-white/20 bg-black font-mono"
    >
      <div data-lenis-prevent className="flex flex-col h-full max-h-[85dvh]">
        {/* Pinned Header */}
        <div className="p-4 sm:p-6 border-b border-white/10 bg-black/90 backdrop-blur-sm z-10">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-2 h-2 bg-[var(--color-plasma-orange)]" />
            <span className="text-[10px] uppercase font-bold tracking-widest text-[var(--color-plasma-orange)]">
              Privacy &amp; Cookies
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold uppercase tracking-tight text-white">
            Cookie Preferences
          </h2>
          <p className="mt-1 text-xs text-gray-400 leading-relaxed">
            Choose which cookies you allow us to use. Essential cookies are required for basic website functions, while analytics and preference cookies help us improve your experience.
          </p>
        </div>

        {/* Scrollable Category Modules */}
        <div
          data-lenis-prevent
          className="p-4 sm:p-6 space-y-4 overflow-y-auto max-h-[55dvh] overscroll-contain"
        >
          {/* 1. Essential Cookies */}
          <div className="border border-white/10 bg-white/[0.02] p-4 transition-colors">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold uppercase text-white tracking-wide">
                  Essential Cookies
                </h3>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Required for core features such as secure sign-in, account security, and payment processing. These cannot be disabled.
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <ToggleSwitch
                  checked={true}
                  disabled={true}
                  ariaLabel="Essential Cookies - Always Active"
                />
                <span className="text-[9px] uppercase tracking-wider text-gray-400 font-mono">
                  Always Active
                </span>
              </div>
            </div>
          </div>

          {/* 2. Preferences & Functionality */}
          <div className="border border-white/10 bg-white/[0.02] p-4 hover:border-white/20 transition-colors">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold uppercase text-white tracking-wide">
                  Preferences &amp; Functionality
                </h3>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Remember your settings (such as audio effects and display preferences) to give you a personalized and seamless experience.
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <ToggleSwitch
                  checked={localCategories.functional}
                  onChange={(checked) =>
                    setLocalCategories((prev) => ({
                      ...prev,
                      functional: checked,
                    }))
                  }
                  ariaLabel="Toggle Preferences & Functionality Cookies"
                />
                <span className="text-[9px] uppercase tracking-wider text-gray-500 font-mono">
                  {localCategories.functional ? "Enabled" : "Disabled"}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Analytics */}
          <div className="border border-white/10 bg-white/[0.02] p-4 hover:border-white/20 transition-colors">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold uppercase text-white tracking-wide">
                  Analytics
                </h3>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Help us understand how visitors interact with our website through Google Analytics, allowing us to fix issues and improve content. All information is collected anonymously.
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <ToggleSwitch
                  checked={localCategories.analytics}
                  onChange={(checked) =>
                    setLocalCategories((prev) => ({
                      ...prev,
                      analytics: checked,
                    }))
                  }
                  ariaLabel="Toggle Analytics Cookies"
                />
                <span className="text-[9px] uppercase tracking-wider text-gray-500 font-mono">
                  {localCategories.analytics ? "Enabled" : "Disabled"}
                </span>
              </div>
            </div>
          </div>

          {/* 4. Marketing & Updates */}
          <div className="border border-white/10 bg-white/[0.02] p-4 hover:border-white/20 transition-colors">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold uppercase text-white tracking-wide">
                  Marketing &amp; Updates
                </h3>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Allow us to measure the reach of mission announcements, workshops, and educational updates.
                </p>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <ToggleSwitch
                  checked={localCategories.marketing}
                  onChange={(checked) =>
                    setLocalCategories((prev) => ({
                      ...prev,
                      marketing: checked,
                    }))
                  }
                  ariaLabel="Toggle Marketing & Updates Cookies"
                />
                <span className="text-[9px] uppercase tracking-wider text-gray-500 font-mono">
                  {localCategories.marketing ? "Enabled" : "Disabled"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Pinned Action Footer */}
        <div className="p-4 sm:p-5 border-t border-white/10 bg-black/95 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 z-10">
          <button
            type="button"
            onClick={handleEssentialOnly}
            className="px-4 py-2 text-xs font-mono uppercase tracking-widest text-gray-400 hover:text-white border border-white/20 hover:border-white/50 transition-colors cursor-pointer text-center rounded-none"
          >
            Essential Only
          </button>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleSavePreferences}
              className="px-5 py-2 text-xs font-mono uppercase tracking-widest text-white border border-white/40 hover:border-[var(--color-plasma-orange)] hover:text-[var(--color-plasma-orange)] transition-colors cursor-pointer text-center rounded-none"
            >
              Save Preferences
            </button>
            <button
              type="button"
              onClick={handleAcceptAll}
              className="px-5 py-2 text-xs font-mono uppercase tracking-widest bg-[var(--color-plasma-orange)] hover:bg-[var(--color-plasma-orange-hover)] text-black font-bold transition-colors cursor-pointer text-center rounded-none"
            >
              Accept All
            </button>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}
