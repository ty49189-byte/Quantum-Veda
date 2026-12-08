import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  Video,
  Users,
  Calendar,
  Sparkles,
  MapPin,
  Mic,
  X,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  Download,
  Search,
  Code,
  Layers,
  FileCheck,
} from "lucide-react";
import type {
  CoalescedEvent,
  LivePurchase,
  LiveUser,
  EventAttendee,
} from "./events-types";
import { extractEventAttendees } from "./events-types";

export interface EventInspectModalProps {
  event: CoalescedEvent;
  purchases?: LivePurchase[];
  users?: LiveUser[];
  onClose: () => void;
  onInspectRaw?: (title: string, data: Record<string, unknown>) => void;
}

export function EventInspectModal({
  event,
  purchases = [],
  users = [],
  onClose,
  onInspectRaw,
}: EventInspectModalProps) {
  const [activeTab, setActiveTab] = useState<"credentials" | "attendees" | "raw">("credentials");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [attendeeSearch, setAttendeeSearch] = useState<string>("");
  const [attendeeSourceFilter, setAttendeeSourceFilter] = useState<"all" | "purchase" | "user_registration">("all");

  // Keyboard navigation: Close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Copy helper
  const handleCopy = useCallback((text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey(null);
    }, 2000);
  }, []);

  // Compute registered attendees
  const allAttendees = useMemo(() => {
    return extractEventAttendees(event, purchases, users);
  }, [event, purchases, users]);

  // Filtered attendees
  const filteredAttendees = useMemo(() => {
    const q = attendeeSearch.toLowerCase().trim();
    return allAttendees.filter((att) => {
      if (attendeeSourceFilter !== "all" && att.source !== attendeeSourceFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (att.name || "").toLowerCase().includes(q) ||
        (att.email || "").toLowerCase().includes(q) ||
        (att.userId || "").toLowerCase().includes(q) ||
        (att.orderId || "").toLowerCase().includes(q)
      );
    });
  }, [allAttendees, attendeeSearch, attendeeSourceFilter]);

  // Gated Session Content Analysis
  const evObj = (event.raw || {}) as Record<string, unknown>;
  const publicDoc = (evObj.publicDoc || event.raw || {}) as Record<string, unknown>;
  const privDoc = (evObj.privateDoc || {}) as Record<string, unknown>;
  const gatedContent = (evObj.gatedContent || publicDoc.gatedContent || privDoc.gatedContent || {}) as Record<string, unknown>;

  const meetingUrl = event.meetingUrl;
  const meetingPasscode =
    (typeof gatedContent.passcode === "string" ? gatedContent.passcode : undefined) ||
    (typeof gatedContent.meetingPassword === "string" ? gatedContent.meetingPassword : undefined) ||
    (typeof gatedContent.accessKey === "string" ? gatedContent.accessKey : undefined) ||
    (typeof privDoc.passcode === "string" ? privDoc.passcode : undefined);

  const recordingUrl =
    (typeof gatedContent.recordingUrl === "string" ? gatedContent.recordingUrl : undefined) ||
    (typeof gatedContent.playbackUrl === "string" ? gatedContent.playbackUrl : undefined) ||
    (typeof privDoc.recordingUrl === "string" ? (privDoc.recordingUrl as string) : undefined);

  // Security isolation check: verify meetingUrl is NOT exposed in public metadata
  const publicMeta = (publicDoc.publicMetadata || {}) as Record<string, unknown>;
  const hasPublicLeak = Boolean(publicMeta.meetingUrl || publicMeta.passcode);

  // Verification status
  const isMeetingConfigured = Boolean(meetingUrl);
  const isCriticalMissing = event.status === "Published" && event.isUpcoming && !isMeetingConfigured;

  // Export Attendees CSV
  const handleExportAttendeesCsv = useCallback(() => {
    if (!filteredAttendees.length) return;

    const headers = [
      "Event_ID",
      "Event_Title",
      "Attendee_Name",
      "Attendee_Email",
      "Attendee_Phone",
      "User_ID",
      "Acquisition_Source",
      "Order_ID",
      "Amount_Paid_INR",
      "Registration_Status",
      "Registered_At",
    ];

    const rows = filteredAttendees.map((att) => [
      `"${event.id}"`,
      `"${(event.title || "").replace(/"/g, '""')}"`,
      `"${(att.name || "").replace(/"/g, '""')}"`,
      `"${(att.email || "").replace(/"/g, '""')}"`,
      `"${att.phone || ""}"`,
      `"${att.userId}"`,
      `"${att.source}"`,
      `"${att.orderId || ""}"`,
      att.amountPaid ?? 0,
      `"${att.status || "active"}"`,
      `"${att.registeredAt || ""}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `event-attendees-${event.id}-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [event, filteredAttendees]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-black border border-white/20 p-6 w-full max-w-4xl max-h-[88vh] flex flex-col relative shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Plasma Orange Corner Accents */}
        <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-[var(--color-plasma-orange)] pointer-events-none" />
        <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-[var(--color-plasma-orange)] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-[var(--color-plasma-orange)] pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-[var(--color-plasma-orange)] pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-white/10 pb-4 shrink-0">
          <div className="space-y-1 max-w-[80%]">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-cyan-400 uppercase tracking-widest font-mono font-bold flex items-center gap-1">
                <Video className="w-3 h-3" />
                EVENT CREDENTIAL & ROSTER AUDIT
              </span>
              <span className="text-zinc-600 font-mono text-[10px]">|</span>
              <span className="text-zinc-400 font-mono text-[10px]">ID: {event.id}</span>
            </div>
            <h3 className="text-base font-bold text-white uppercase tracking-tight line-clamp-1">
              {event.title || "Untitled Masterclass"}
            </h3>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-400">
              <span className="flex items-center gap-1 text-zinc-300">
                <Mic className="w-3 h-3 text-[var(--color-plasma-orange)]" />
                {event.speaker || "To Be Announced"}
              </span>
              <span className="text-zinc-600">•</span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3 text-zinc-500" />
                {event.format || "Webinar"} ({event.location || "Online"})
              </span>
              <span className="text-zinc-600">•</span>
              <span className="flex items-center gap-1 text-zinc-300 font-mono">
                <Calendar className="w-3 h-3 text-cyan-400" />
                {event.formattedDate || "Scheduled"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {event.status === "Published" ? (
              <span className="px-2 py-0.5 border border-emerald-500/40 bg-emerald-950/20 text-emerald-400 text-[10px] uppercase font-bold tracking-wider inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                PUBLISHED
              </span>
            ) : event.status === "Draft" ? (
              <span className="px-2 py-0.5 border border-amber-500/40 bg-amber-950/20 text-amber-300 text-[10px] uppercase font-bold tracking-wider">
                DRAFT
              </span>
            ) : (
              <span className="px-2 py-0.5 border border-zinc-500/40 bg-zinc-900/40 text-zinc-400 text-[10px] uppercase font-bold tracking-wider">
                ARCHIVED
              </span>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 border border-white/20 text-zinc-400 hover:text-white hover:border-white transition-colors cursor-pointer"
              title="Close modal (Escape)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Tab Controls */}
        <div className="flex items-center gap-2 border-b border-white/10 pt-3 pb-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("credentials")}
            className={`px-3 py-1.5 text-xs uppercase tracking-wider font-mono flex items-center gap-1.5 border cursor-pointer transition-colors ${
              activeTab === "credentials"
                ? "border-[var(--color-plasma-orange)] bg-[var(--color-plasma-orange)]/15 text-white font-bold"
                : "border-transparent text-zinc-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Gated Content & Session Access</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("attendees")}
            className={`px-3 py-1.5 text-xs uppercase tracking-wider font-mono flex items-center gap-1.5 border cursor-pointer transition-colors ${
              activeTab === "attendees"
                ? "border-[var(--color-plasma-orange)] bg-[var(--color-plasma-orange)]/15 text-white font-bold"
                : "border-transparent text-zinc-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Registered Attendees ({allAttendees.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("raw")}
            className={`px-3 py-1.5 text-xs uppercase tracking-wider font-mono flex items-center gap-1.5 border cursor-pointer transition-colors ${
              activeTab === "raw"
                ? "border-[var(--color-plasma-orange)] bg-[var(--color-plasma-orange)]/15 text-white font-bold"
                : "border-transparent text-zinc-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Code className="w-3.5 h-3.5" />
            <span>Raw JSON Data</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4">
          {/* TAB 1: Gated Content & Credentials */}
          {activeTab === "credentials" && (
            <div className="space-y-4">
              {/* Critical Alert if Missing URL for Upcoming Published Event */}
              {isCriticalMissing && (
                <div className="border border-rose-500/50 bg-rose-950/20 p-3.5 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-rose-300 uppercase tracking-wider">
                      Critical Session Warning: Meeting Credentials Missing
                    </h4>
                    <p className="text-[11px] text-rose-200/80 mt-0.5 leading-relaxed">
                      This session is published and scheduled for an upcoming date, but no live meeting URL
                      (Google Meet, Zoom, or Teams) is configured. Registered attendees will not be able to
                      access the broadcast room until credentials are saved.
                    </p>
                  </div>
                </div>
              )}

              {/* Gated Meeting URL Card */}
              <div className="border border-white/10 p-4 bg-white/[0.02] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Video className="w-4 h-4 text-[var(--color-plasma-orange)]" />
                    <span className="text-xs font-bold text-white uppercase tracking-wider">
                      Live Broadcast / Meeting URL
                    </span>
                  </div>
                  {isMeetingConfigured ? (
                    <span className="text-[10px] text-emerald-400 border border-emerald-500/30 bg-emerald-950/20 px-2 py-0.5 font-mono uppercase font-bold flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      Configured & Linked
                    </span>
                  ) : (
                    <span className="text-[10px] text-amber-400 border border-amber-500/30 bg-amber-950/20 px-2 py-0.5 font-mono uppercase font-bold">
                      Pending Configuration
                    </span>
                  )}
                </div>

                {isMeetingConfigured ? (
                  <div className="space-y-2">
                    <div className="p-2.5 bg-black border border-white/15 font-mono text-xs text-cyan-300 break-all select-all flex items-center justify-between gap-3">
                      <span>{meetingUrl}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopy(meetingUrl!, "meetingUrl")}
                          className="px-2 py-1 border border-white/20 text-[10px] uppercase text-zinc-300 hover:text-white hover:border-white transition-colors cursor-pointer flex items-center gap-1"
                        >
                          {copiedKey === "meetingUrl" ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span className="text-emerald-400">COPIED</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>COPY</span>
                            </>
                          )}
                        </button>
                        <a
                          href={meetingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-1 border border-cyan-500/40 bg-cyan-950/20 text-[10px] uppercase text-cyan-300 hover:bg-cyan-500 hover:text-black transition-colors cursor-pointer flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>LAUNCH</span>
                        </a>
                      </div>
                    </div>
                    <p className="text-[10px] text-zinc-500">
                      Gated credentials are automatically decrypted and sent to confirmed ticket holders.
                    </p>
                  </div>
                ) : (
                  <div className="p-3 bg-black/60 border border-dashed border-white/15 text-zinc-500 text-xs font-mono">
                    No meeting link registered in <code className="text-zinc-400">gatedContent.meetingUrl</code> or <code className="text-zinc-400">privateDoc.meetingUrl</code>.
                  </div>
                )}
              </div>

              {/* Passcode & Security Isolation Strip */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Passcode / Access Key Check */}
                <div className="border border-white/10 p-4 bg-white/[0.02] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-mono">
                      Meeting Passcode / Pin
                    </span>
                    {meetingPasscode ? (
                      <span className="text-[9px] text-emerald-400 border border-emerald-500/30 px-1.5 py-0.2 uppercase font-mono">
                        Protected
                      </span>
                    ) : (
                      <span className="text-[9px] text-zinc-500 border border-white/10 px-1.5 py-0.2 uppercase font-mono">
                        Open Entry
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-mono font-bold text-white flex items-center justify-between">
                    <span>{meetingPasscode || "None Required"}</span>
                    {meetingPasscode && (
                      <button
                        type="button"
                        onClick={() => handleCopy(meetingPasscode, "passcode")}
                        className="text-[10px] text-zinc-400 hover:text-white cursor-pointer"
                        title="Copy Passcode"
                      >
                        {copiedKey === "passcode" ? "COPIED" : "COPY"}
                      </button>
                    )}
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    Required for entry by video conferencing clients.
                  </div>
                </div>

                {/* Credential Quarantine / Isolation Check */}
                <div className="border border-white/10 p-4 bg-white/[0.02] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-wider text-zinc-400 font-mono">
                      Firestore Quarantine Audit
                    </span>
                    {!hasPublicLeak ? (
                      <span className="text-[9px] text-emerald-400 border border-emerald-500/30 px-1.5 py-0.2 uppercase font-mono flex items-center gap-1">
                        <ShieldCheck className="w-2.5 h-2.5" />
                        SECURE
                      </span>
                    ) : (
                      <span className="text-[9px] text-rose-400 border border-rose-500/30 px-1.5 py-0.2 uppercase font-mono">
                        LEAK DETECTED
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono text-zinc-300">
                    {!hasPublicLeak
                      ? "Gated credentials isolated from public client queries."
                      : "WARNING: Gated credentials detected in public metadata."}
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    Protects session links from being accessed without verified enrollment.
                  </div>
                </div>
              </div>

              {/* Recording & Post-Session Replay Check */}
              <div className="border border-white/10 p-4 bg-white/[0.02] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-cyan-400" />
                    Session Archive & Recording Replay
                  </span>
                  {recordingUrl ? (
                    <span className="text-[10px] text-cyan-400 border border-cyan-500/30 bg-cyan-950/20 px-2 py-0.5 font-mono uppercase font-bold">
                      Recording Linked
                    </span>
                  ) : (
                    <span className="text-[10px] text-zinc-500 border border-white/10 px-2 py-0.5 font-mono uppercase">
                      No Archive
                    </span>
                  )}
                </div>
                {recordingUrl ? (
                  <div className="p-2 bg-black border border-white/15 font-mono text-xs text-cyan-300 flex items-center justify-between">
                    <span className="truncate max-w-[80%]">{recordingUrl}</span>
                    <a
                      href={recordingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] uppercase text-zinc-400 hover:text-white cursor-pointer"
                    >
                      OPEN
                    </a>
                  </div>
                ) : (
                  <p className="text-[11px] text-zinc-500">
                    No recording link has been uploaded for this masterclass session yet.
                  </p>
                )}
              </div>

              {/* Session Pricing & Attendance Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="border border-white/10 p-3 bg-white/[0.02]">
                  <div className="text-[10px] text-zinc-400 uppercase font-mono">Admission Fee</div>
                  <div className="text-base font-bold text-white mt-0.5 font-mono">
                    {event.isFree ? "Free Access" : `₹${event.cost} INR`}
                  </div>
                </div>
                <div className="border border-white/10 p-3 bg-white/[0.02]">
                  <div className="text-[10px] text-zinc-400 uppercase font-mono">Enrolled Attendees</div>
                  <div className="text-base font-bold text-cyan-400 mt-0.5 font-mono">
                    {event.dynamicSeatsSold} / {event.capacity}
                  </div>
                </div>
                <div className="border border-white/10 p-3 bg-white/[0.02]">
                  <div className="text-[10px] text-zinc-400 uppercase font-mono">Available Seats</div>
                  <div className="text-base font-bold text-emerald-400 mt-0.5 font-mono">
                    {event.openSeats} Remaining
                  </div>
                </div>
                <div className="border border-white/10 p-3 bg-white/[0.02]">
                  <div className="text-[10px] text-zinc-400 uppercase font-mono">Occupancy Rate</div>
                  <div className="text-base font-bold text-[var(--color-plasma-orange)] mt-0.5 font-mono">
                    {event.occupancyPct}%
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Registered Attendees */}
          {activeTab === "attendees" && (
            <div className="space-y-3">
              {/* Controls bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-white/10 p-3 bg-white/[0.02]">
                <div className="flex items-center gap-2">
                  <div className="relative flex items-center">
                    <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 pointer-events-none" />
                    <input
                      type="text"
                      value={attendeeSearch}
                      onChange={(e) => setAttendeeSearch(e.target.value)}
                      placeholder="SEARCH ATTENDEES (NAME, EMAIL, ORDER)..."
                      className="bg-black border border-white/20 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-[var(--color-plasma-orange)] w-60 md:w-72 font-mono"
                    />
                  </div>

                  {/* Source filter tabs */}
                  <div className="flex items-center gap-1 font-mono text-[10px]">
                    {(["all", "purchase", "user_registration"] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setAttendeeSourceFilter(mode)}
                        className={`px-2 py-1 border uppercase cursor-pointer ${
                          attendeeSourceFilter === mode
                            ? "border-[var(--color-plasma-orange)] bg-[var(--color-plasma-orange)]/20 text-white font-bold"
                            : "border-white/10 text-zinc-400 hover:text-white"
                        }`}
                      >
                        {mode === "all" ? "ALL" : mode === "purchase" ? "ORDERS" : "USERS"}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleExportAttendeesCsv}
                  disabled={!filteredAttendees.length}
                  className="px-3 py-1.5 border border-white/20 text-xs uppercase hover:bg-white hover:text-black transition-colors cursor-pointer inline-flex items-center gap-1.5 font-bold tracking-wider font-mono disabled:opacity-40"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>EXPORT CSV ({filteredAttendees.length})</span>
                </button>
              </div>

              {/* Attendees Table */}
              <div className="border border-white/10 overflow-x-auto max-h-[46vh]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-black text-[10px] uppercase text-zinc-400 sticky top-0 border-b border-white/10 font-mono">
                    <tr>
                      <th className="py-2.5 px-3">Attendee</th>
                      <th className="py-2.5 px-3">User ID</th>
                      <th className="py-2.5 px-3">Source & Order</th>
                      <th className="py-2.5 px-3">Tuition Paid</th>
                      <th className="py-2.5 px-3">Registered Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAttendees.map((att) => (
                      <tr
                        key={att.id}
                        className="border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-white text-xs">{att.name}</div>
                          <div className="text-[10px] text-zinc-400 font-mono">{att.email}</div>
                          {att.phone && (
                            <div className="text-[9px] text-zinc-500 font-mono">{att.phone}</div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[10px] text-zinc-400">
                          {att.userId}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1.5">
                            {att.source === "purchase" ? (
                              <span className="px-1.5 py-0.2 border border-[var(--color-plasma-orange)]/40 bg-[var(--color-plasma-orange)]/15 text-[var(--color-plasma-orange)] text-[9px] uppercase font-bold font-mono">
                                Order
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.2 border border-cyan-500/40 bg-cyan-950/20 text-cyan-400 text-[9px] uppercase font-bold font-mono">
                                Profile
                              </span>
                            )}
                            {att.orderId && (
                              <span className="text-[10px] font-mono text-zinc-400">
                                #{att.orderId}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-xs">
                          {att.amountPaid ? (
                            <span className="font-bold text-[var(--color-plasma-orange)]">
                              ₹{att.amountPaid}
                            </span>
                          ) : (
                            <span className="text-emerald-400 font-bold text-[10px] uppercase">
                              Free Unlock
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[10px] text-zinc-400">
                          {att.registeredAt ? (
                            new Date(att.registeredAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          ) : (
                            "N/A"
                          )}
                        </td>
                      </tr>
                    ))}

                    {!filteredAttendees.length && (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-zinc-500 text-xs font-mono">
                          NO ATTENDEE REGISTRATIONS FOUND FOR THIS SESSION
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: Raw JSON Data */}
          {activeTab === "raw" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border border-white/10 p-3 bg-white/[0.02]">
                <div className="text-xs text-zinc-300 font-mono">
                  Underlying Firestore document and metadata for event <code className="text-cyan-400">{event.id}</code>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(JSON.stringify(event.raw, null, 2), "rawJson")}
                    className="px-3 py-1 border border-white/20 text-xs uppercase font-mono text-zinc-300 hover:text-white hover:border-white transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    {copiedKey === "rawJson" ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        <span className="text-emerald-400 font-bold">COPIED</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>COPY JSON</span>
                      </>
                    )}
                  </button>

                  {onInspectRaw && (
                    <button
                      type="button"
                      onClick={() => onInspectRaw(`Event Record: ${event.title}`, event.raw as Record<string, unknown>)}
                      className="px-3 py-1 border border-cyan-500/40 bg-cyan-950/20 text-xs uppercase font-mono text-cyan-300 hover:bg-cyan-500 hover:text-black transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>OPEN IN GLOBAL INSPECTOR</span>
                    </button>
                  )}
                </div>
              </div>

              <pre className="p-4 bg-black border border-white/15 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-[46vh] leading-relaxed">
                {JSON.stringify(event.raw, null, 2)}
              </pre>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-white/10 pt-4 shrink-0 font-mono text-xs">
          <div className="text-zinc-500 text-[11px]">
            Capacity: <span className="text-white font-bold">{event.capacity}</span> | Enrolled:{" "}
            <span className="text-white font-bold">{event.dynamicSeatsSold}</span> | Open:{" "}
            <span className="text-emerald-400 font-bold">{event.openSeats}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-white text-black font-bold text-xs uppercase hover:bg-[var(--color-plasma-orange)] hover:text-white transition-colors cursor-pointer rounded-none"
          >
            DISMISS
          </button>
        </div>
      </div>
    </div>
  );
}
