"use client";

import React, { useState, useEffect } from "react";
import { AdminPlanWithEnrollments } from "@/lib/plans";

interface PortalPlanEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: AdminPlanWithEnrollments | null;
  onSave: (payload: {
    planId: string;
    pricing: {
      earlyBirdPrice: number;
      regularPrice: number;
      earlyBirdLimit: number;
      membersEnrolled: number;
      totalCapacity: number;
    };
    campaign: {
      isTimeLimited: boolean;
      flashSaleStartsAt: string | null;
      flashSaleExpiresAt: string | null;
    };
    durationMonths: number;
    durationLabel: string;
    status: "active" | "paused" | "sold_out";
  }) => Promise<void>;
  isSaving: boolean;
}

export function PortalPlanEditModal({
  isOpen,
  onClose,
  plan,
  onSave,
  isSaving,
}: PortalPlanEditModalProps) {
  const [earlyBirdPrice, setEarlyBirdPrice] = useState(0);
  const [regularPrice, setRegularPrice] = useState(0);
  const [earlyBirdLimit, setEarlyBirdLimit] = useState(0);
  const [membersEnrolled, setMembersEnrolled] = useState(0);
  const [totalCapacity, setTotalCapacity] = useState(100);
  const [durationMonths, setDurationMonths] = useState(3);
  const [durationLabel, setDurationLabel] = useState("");
  const [status, setStatus] = useState<"active" | "paused" | "sold_out">("active");

  const [isTimeLimited, setIsTimeLimited] = useState(false);
  const [flashSaleStartsAt, setFlashSaleStartsAt] = useState("");
  const [flashSaleExpiresAt, setFlashSaleExpiresAt] = useState("");

  useEffect(() => {
    if (plan) {
      setEarlyBirdPrice(plan.pricing?.earlyBirdPrice || 0);
      setRegularPrice(plan.pricing?.regularPrice || 0);
      setEarlyBirdLimit(plan.pricing?.earlyBirdLimit || 0);
      setMembersEnrolled(plan.pricing?.membersEnrolled || 0);
      setTotalCapacity(plan.pricing?.totalCapacity || 100);
      setDurationMonths(plan.durationMonths || 3);
      setDurationLabel(plan.durationLabel || `${plan.durationMonths || 3} Months`);
      setStatus(plan.status || "active");

      setIsTimeLimited(Boolean(plan.campaign?.isTimeLimited));
      setFlashSaleStartsAt(
        plan.campaign?.flashSaleStartsAt
          ? new Date(plan.campaign.flashSaleStartsAt).toISOString().slice(0, 16)
          : ""
      );
      setFlashSaleExpiresAt(
        plan.campaign?.flashSaleExpiresAt
          ? new Date(plan.campaign.flashSaleExpiresAt).toISOString().slice(0, 16)
          : ""
      );
    }
  }, [plan]);

  if (!isOpen || !plan) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({
      planId: plan.id,
      pricing: {
        earlyBirdPrice: Number(earlyBirdPrice),
        regularPrice: Number(regularPrice),
        earlyBirdLimit: Number(earlyBirdLimit),
        membersEnrolled: Number(membersEnrolled),
        totalCapacity: Number(totalCapacity),
      },
      campaign: {
        isTimeLimited,
        flashSaleStartsAt: isTimeLimited && flashSaleStartsAt ? new Date(flashSaleStartsAt).toISOString() : null,
        flashSaleExpiresAt: isTimeLimited && flashSaleExpiresAt ? new Date(flashSaleExpiresAt).toISOString() : null,
      },
      durationMonths: Number(durationMonths),
      durationLabel: durationLabel.trim() || `${durationMonths} Months`,
      status,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="bg-black border border-white/20 max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-none font-mono text-white p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="border-b border-white/10 pb-4 flex justify-between items-start">
          <div>
            <div className="text-[10px] tracking-widest text-[var(--color-plasma-orange)] uppercase font-semibold">
              PLAN CONFIGURATION
            </div>
            <h2 className="text-xl font-bold uppercase tracking-wide mt-1">
              {plan.title}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              ID: {plan.id} • Track: {plan.trackId}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-white text-lg px-2 py-1 border border-transparent hover:border-white/20 transition-colors"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section: Pricing & Limits */}
          <div className="space-y-4">
            <h3 className="text-xs uppercase tracking-widest font-bold text-gray-300 border-l-2 border-[var(--color-plasma-orange)] pl-2">
              PRICING & SEAT LIMITS
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-gray-400 mb-1">
                  Early Bird Price (₹ INR)
                </label>
                <input
                  type="number"
                  min="0"
                  value={earlyBirdPrice}
                  onChange={(e) => setEarlyBirdPrice(Number(e.target.value))}
                  required
                  className="w-full bg-black border border-white/20 px-3 py-2 text-sm text-white focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-gray-400 mb-1">
                  Regular Price (₹ INR)
                </label>
                <input
                  type="number"
                  min="0"
                  value={regularPrice}
                  onChange={(e) => setRegularPrice(Number(e.target.value))}
                  required
                  className="w-full bg-black border border-white/20 px-3 py-2 text-sm text-white focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-gray-400 mb-1">
                  Early Bird Seat Quota
                </label>
                <input
                  type="number"
                  min="1"
                  value={earlyBirdLimit}
                  onChange={(e) => setEarlyBirdLimit(Number(e.target.value))}
                  required
                  className="w-full bg-black border border-white/20 px-3 py-2 text-sm text-white focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
                />
                <p className="text-[10px] text-gray-500 mt-1">
                  CTO limit for discounted early access
                </p>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-gray-400 mb-1">
                  Members Currently Enrolled
                </label>
                <input
                  type="number"
                  min="0"
                  value={membersEnrolled}
                  onChange={(e) => setMembersEnrolled(Number(e.target.value))}
                  required
                  className="w-full bg-black border border-white/20 px-3 py-2 text-sm text-white focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
                />
                <p className="text-[10px] text-gray-500 mt-1">
                  Seats remaining: {Math.max(0, earlyBirdLimit - membersEnrolled)}
                </p>
              </div>
            </div>
          </div>

          {/* Section: Duration & Status */}
          <div className="space-y-4">
            <h3 className="text-xs uppercase tracking-widest font-bold text-gray-300 border-l-2 border-[var(--color-plasma-orange)] pl-2">
              DURATION & OPERATIONAL STATUS
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-gray-400 mb-1">
                  Duration (Months)
                </label>
                <input
                  type="number"
                  min="1"
                  max="48"
                  value={durationMonths}
                  onChange={(e) => setDurationMonths(Number(e.target.value))}
                  required
                  className="w-full bg-black border border-white/20 px-3 py-2 text-sm text-white focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-gray-400 mb-1">
                  Duration Label
                </label>
                <input
                  type="text"
                  value={durationLabel}
                  onChange={(e) => setDurationLabel(e.target.value)}
                  placeholder="e.g. 3 Months"
                  required
                  className="w-full bg-black border border-white/20 px-3 py-2 text-sm text-white focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-gray-400 mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as "active" | "paused" | "sold_out")}
                  className="w-full bg-black border border-white/20 px-3 py-2 text-sm text-white focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none cursor-pointer"
                >
                  <option value="active">Active (Available)</option>
                  <option value="paused">Paused (Temporarily Hidden)</option>
                  <option value="sold_out">Sold Out</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section: Time-Limited Flash Campaign */}
          <div className="space-y-4 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs uppercase tracking-widest font-bold text-gray-300 border-l-2 border-[var(--color-plasma-orange)] pl-2">
                  TIME-LIMITED FLASH CAMPAIGN
                </h3>
                <p className="text-[10px] text-gray-500 mt-1 pl-2">
                  When enabled, early bird pricing expires after the designated timestamp regardless of seat count.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isTimeLimited}
                  onChange={(e) => setIsTimeLimited(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:h-5 after:w-5 after:transition-all peer-checked:bg-[var(--color-plasma-orange)]"></div>
              </label>
            </div>

            {isTimeLimited && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white/5 p-4 border border-white/10">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-gray-400 mb-1">
                    Flash Sale Start Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={flashSaleStartsAt}
                    onChange={(e) => setFlashSaleStartsAt(e.target.value)}
                    className="w-full bg-black border border-white/20 px-3 py-2 text-sm text-white focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-gray-400 mb-1">
                    Flash Sale Expiry Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={flashSaleExpiresAt}
                    onChange={(e) => setFlashSaleExpiresAt(e.target.value)}
                    className="w-full bg-black border border-white/20 px-3 py-2 text-sm text-white focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 border border-white/20 text-gray-300 text-xs uppercase tracking-wider hover:border-white hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2 bg-[var(--color-plasma-orange)] text-white font-semibold text-xs uppercase tracking-wider hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {isSaving ? "Saving Updates..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
