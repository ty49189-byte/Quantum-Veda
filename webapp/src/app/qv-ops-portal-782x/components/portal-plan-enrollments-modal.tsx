"use client";

import React from "react";
import { AdminPlanWithEnrollments } from "@/lib/plans";

interface PortalPlanEnrollmentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: AdminPlanWithEnrollments | null;
}

export function PortalPlanEnrollmentsModal({
  isOpen,
  onClose,
  plan,
}: PortalPlanEnrollmentsModalProps) {
  if (!isOpen || !plan) return null;

  const enrollments = plan.enrollments || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="bg-black border border-white/20 max-w-4xl w-full max-h-[90vh] flex flex-col rounded-none font-mono text-white p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="border-b border-white/10 pb-4 flex justify-between items-start">
          <div>
            <div className="text-[10px] tracking-widest text-[var(--color-plasma-orange)] uppercase font-semibold">
              MEMBER ENROLLMENT REGISTRY
            </div>
            <h2 className="text-xl font-bold uppercase tracking-wide mt-1">
              {plan.title}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Total Enrolled: {plan.pricing?.membersEnrolled || 0} • Recorded Records: {enrollments.length}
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

        {/* Content Table */}
        <div className="flex-1 overflow-y-auto border border-white/10">
          {enrollments.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <p className="text-xs uppercase tracking-widest text-gray-400">
                NO ENROLLMENT RECORDS LOGGED IN SUBCOLLECTION YET
              </p>
              <p className="text-[11px] text-gray-600">
                Purchases made through Razorpay verification will automatically populate here.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-white/5 border-b border-white/10 uppercase tracking-widest text-gray-400 text-[10px]">
                <tr>
                  <th className="p-3">Order / Receipt</th>
                  <th className="p-3">User / Identity</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Enrolled At</th>
                  <th className="p-3">Access Expiration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {enrollments.map((enr) => {
                  const isExpired =
                    enr.expiresAt && new Date(enr.expiresAt).getTime() < Date.now();
                  return (
                    <tr key={enr.id || enr.orderId} className="hover:bg-white/[0.02]">
                      <td className="p-3 font-semibold text-white">
                        {enr.orderId || enr.id}
                      </td>
                      <td className="p-3 text-gray-300">
                        <div>{enr.userId || "—"}</div>
                        {(enr.email || enr.phone) && (
                          <div className="text-[10px] text-gray-500">
                            {enr.email} {enr.phone ? `(${enr.phone})` : ""}
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-[var(--color-plasma-orange)] font-semibold">
                        ₹{enr.amount || 0}
                      </td>
                      <td className="p-3 text-gray-400 text-[11px]">
                        {enr.enrolledAt
                          ? new Date(enr.enrolledAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : "—"}
                      </td>
                      <td className="p-3 text-[11px]">
                        {enr.expiresAt ? (
                          <span
                            className={
                              isExpired ? "text-red-400 font-semibold" : "text-green-400"
                            }
                          >
                            {new Date(enr.expiresAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                            {isExpired ? " (Expired)" : " (Active)"}
                          </span>
                        ) : (
                          "Perpetual"
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-white/10 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 border border-white/20 text-gray-300 text-xs uppercase tracking-wider hover:border-white hover:text-white transition-colors"
          >
            Close Registry
          </button>
        </div>
      </div>
    </div>
  );
}
