import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Copy,
  Check,
  Calendar,
  Phone,
  Mail,
  ShieldCheck,
  CreditCard,
  Clock,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Code,
  Terminal,
  Activity,
  Layers,
} from 'lucide-react';
import type { UserProfile } from '../../types';

export interface UserDetailModalProps {
  user: UserProfile | null;
  isOpen: boolean;
  onClose: () => void;
}

// Plan metadata helper
function getPlanDisplayInfo(planKey: string) {
  const normalized = planKey.toLowerCase().trim();

  if (normalized.includes('innovator')) {
    return {
      title: 'Innovators Program (6 Months)',
      track: 'Active CubeSat & VAYUSAT Project Flight Track',
      badgeClass: 'bg-purple-950/80 text-purple-300 border-purple-500/40',
      icon: Sparkles,
    };
  }
  if (normalized.includes('learner')) {
    return {
      title: 'Learners Program (3 Months)',
      track: 'Space Tech, Orbital Dynamics & Telemetry Curriculum',
      badgeClass: 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40',
      icon: Layers,
    };
  }
  if (normalized.includes('builder') || normalized.includes('kit')) {
    return {
      title: planKey.includes('with') ? 'Builder Track (With Hardware Kit)' : 'Builder Track (Standard)',
      track: 'Ground Station SDR & Satellite Payload Lab',
      badgeClass: 'bg-amber-950/80 text-amber-300 border-amber-500/40',
      icon: CreditCard,
    };
  }
  if (normalized.includes('brahmanda')) {
    return {
      title: 'Brahmanda Orbit Track (12 Months)',
      track: 'Deep Space Mission Engineering & Vedic Telemetry',
      badgeClass: 'bg-blue-950/80 text-blue-300 border-blue-500/40',
      icon: ShieldCheck,
    };
  }

  return {
    title: planKey,
    track: 'Quantum Veda Aerospace Track',
    badgeClass: 'bg-slate-800 text-slate-200 border-slate-700',
    icon: CreditCard,
  };
}

// Event metadata helper
function getEventDisplayInfo(eventKey: string) {
  const normalized = eventKey.toLowerCase().trim();

  if (normalized.includes('vikram') || normalized.includes('orbital')) {
    return {
      title: eventKey.startsWith('evt_') ? 'Mission Vikram: Orbital Mechanics & Launch Telemetry' : eventKey,
      category: 'Keynote & Telemetry Summit',
      badgeClass: 'bg-cyan-950/60 text-cyan-400 border-cyan-500/30',
    };
  }
  if (normalized.includes('cubesat') || normalized.includes('station')) {
    return {
      title: eventKey.startsWith('evt_') ? 'CubeSat Ground Station & SDR Lab' : eventKey,
      category: 'Hands-on Technical Lab',
      badgeClass: 'bg-indigo-950/60 text-indigo-400 border-indigo-500/30',
    };
  }
  if (normalized.includes('vedic') || normalized.includes('astronomy')) {
    return {
      title: eventKey.startsWith('evt_') ? 'Vedic Astronomy & Deep Space Navigation' : eventKey,
      category: 'Vedic Philosophy & Aerospace Lecture',
      badgeClass: 'bg-amber-950/60 text-amber-400 border-amber-500/30',
    };
  }

  return {
    title: eventKey,
    category: 'Quantum Veda Masterclass',
    badgeClass: 'bg-slate-800 text-slate-300 border-slate-700',
  };
}

function formatFullTimestamp(value?: string | number | null): string {
  if (!value) return 'Not recorded';
  try {
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'short',
    });
  } catch {
    return String(value);
  }
}

function getRelativeTimeStr(value?: string | number | null): string {
  if (!value) return '';
  try {
    const d = new Date(value);
    if (isNaN(d.getTime())) return '';
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    if (diffMs < 0) return 'Just now';
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 60) return `${diffMins} min${diffMins === 1 ? '' : 's'} ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 30) return `${diffDays} days ago`;
    const diffMonths = Math.floor(diffDays / 30);
    return `${diffMonths} month${diffMonths === 1 ? '' : 's'} ago`;
  } catch {
    return '';
  }
}

export const UserDetailModal: React.FC<UserDetailModalProps> = ({
  user,
  isOpen,
  onClose,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [isRawJsonExpanded, setIsRawJsonExpanded] = useState(false);

  // Sync native dialog element with React isOpen state
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        // Fallback for browsers or standard modal
        if (typeof dialog.showModal === 'function') {
          try {
            dialog.showModal();
          } catch {
            // Already open or error
          }
        } else {
          dialog.setAttribute('open', '');
        }
      }
      // Focus the close button for accessibility
      setTimeout(() => {
        closeButtonRef.current?.focus();
      }, 50);
    } else {
      if (dialog.open) {
        if (typeof dialog.close === 'function') {
          dialog.close();
        } else {
          dialog.removeAttribute('open');
        }
      }
    }
  }, [isOpen]);

  // Keyboard Esc listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Light dismiss on backdrop click
  const handleDialogBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const rect = dialog.getBoundingClientRect();
    const isOutside =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
    if (isOutside) {
      onClose();
    }
  };

  const handleCopyUid = async () => {
    if (!user) return;
    try {
      await navigator.clipboard.writeText(user.uid || user.id);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
    } catch (err) {
      console.warn('Failed to copy UID:', err);
    }
  };

  const handleCopyJson = async () => {
    if (!user) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(user, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    } catch (err) {
      console.warn('Failed to copy JSON:', err);
    }
  };

  if (!isOpen || !user) return null;

  const rawJsonString = JSON.stringify(user, null, 2);
  const relativeLogin = getRelativeTimeStr(user.lastLoginAt);
  const relativeCreated = getRelativeTimeStr(user.createdAt);

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={handleDialogBackdropClick}
      aria-labelledby="user-modal-title"
      aria-describedby="user-modal-description"
      className="fixed inset-0 m-auto z-50 p-0 bg-transparent backdrop:bg-slate-950/80 backdrop:backdrop-blur-sm max-w-2xl w-[94vw] sm:w-[90vw] md:w-[680px] max-h-[90vh] rounded-3xl border border-slate-800 shadow-2xl shadow-cyan-950/40 text-slate-100 focus:outline-none overflow-hidden flex flex-col"
      style={{ overscrollBehavior: 'contain' }}
    >
      {/* Modal Container */}
      <div className="flex flex-col h-full max-h-[90vh] bg-slate-950/95 backdrop-blur-2xl border border-slate-800/90 rounded-3xl overflow-hidden">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-800/80 bg-slate-900/60 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
            <span className="font-mono text-xs uppercase tracking-widest text-cyan-400 font-semibold">
              Quantum Veda Disciple Profile
            </span>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close user details dialog (Press Escape)"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 active:scale-95 transition-all focus:outline-none focus:ring-2 focus:ring-cyan-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6 text-sm">
          {/* Header Card: Avatar, Name, Contacts, UID */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/70 border border-slate-800 flex flex-col sm:flex-row gap-4 sm:gap-5 items-start sm:items-center">
            {/* Avatar / Initials with vibrant gradient ring */}
            <div className="relative shrink-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.name}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-cyan-500/50 shadow-lg shadow-cyan-500/20"
                />
              ) : (
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-cyan-600 via-blue-600 to-indigo-700 border-2 border-cyan-400/50 flex items-center justify-center text-white font-mono font-bold text-2xl sm:text-3xl shadow-lg shadow-cyan-500/20">
                  {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
              )}
              {/* Online/Active status dot */}
              <div
                title={user.isActive ? 'Active User' : 'Inactive User'}
                className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-slate-950 flex items-center justify-center ${
                  user.isActive ? 'bg-emerald-500' : 'bg-slate-500'
                }`}
              >
                {user.isActive && (
                  <span className="w-2 h-2 rounded-full bg-emerald-300 animate-ping opacity-75" />
                )}
              </div>
            </div>

            {/* User Meta Information */}
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="user-modal-title"
                  className="text-lg sm:text-xl font-bold font-mono text-white truncate"
                >
                  {user.name || 'Unnamed Disciple'}
                </h2>

                {/* Status Badges */}
                {user.isActive ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-emerald-950/80 text-emerald-400 border border-emerald-500/40">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Active
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-slate-900 text-slate-400 border border-slate-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-500" />
                    Inactive
                  </span>
                )}

                {user.hasPaidPlan ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-gradient-to-r from-amber-500/20 to-yellow-500/10 text-amber-300 border border-amber-500/40">
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    Paid Member
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-slate-850 text-slate-400 border border-slate-800">
                    Free Explorer
                  </span>
                )}
              </div>

              {/* Email & Phone links */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                <a
                  href={`mailto:${user.email}`}
                  className="inline-flex items-center gap-1.5 hover:text-cyan-400 transition-colors focus:outline-none focus:underline"
                  title="Send email"
                >
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span className="truncate max-w-[200px] sm:max-w-xs">{user.email}</span>
                </a>

                {user.phone && (
                  <a
                    href={`tel:${user.phone}`}
                    className="inline-flex items-center gap-1.5 hover:text-cyan-400 transition-colors focus:outline-none focus:underline"
                    title="Call user"
                  >
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{user.phone}</span>
                  </a>
                )}
              </div>

              {/* UID & Copy Button */}
              <div className="flex items-center gap-2 pt-1">
                <span className="font-mono text-[11px] text-slate-500">UID:</span>
                <code className="px-2 py-0.5 rounded-md bg-slate-950/80 border border-slate-800 text-[11px] font-mono text-cyan-300 truncate max-w-[200px] sm:max-w-xs">
                  {user.uid || user.id}
                </code>
                <button
                  type="button"
                  onClick={handleCopyUid}
                  aria-label="Copy user unique identifier to clipboard"
                  className="min-h-[32px] px-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-mono transition-all flex items-center gap-1 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                >
                  {copiedUid ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-[11px] text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span className="text-[11px]">Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Quick Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3 text-cyan-400" />
                Last Login
              </span>
              <p className="mt-1 font-mono text-xs font-bold text-slate-200 truncate">
                {relativeLogin || 'Never'}
              </p>
              <p className="text-[10px] text-slate-400 truncate">
                {formatFullTimestamp(user.lastLoginAt)}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Calendar className="w-3 h-3 text-blue-400" />
                Joined Date
              </span>
              <p className="mt-1 font-mono text-xs font-bold text-slate-200 truncate">
                {relativeCreated || 'Recent'}
              </p>
              <p className="text-[10px] text-slate-400 truncate">
                {formatFullTimestamp(user.createdAt)}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <CreditCard className="w-3 h-3 text-purple-400" />
                Active Plans
              </span>
              <p className="mt-1 font-mono text-xs font-bold text-slate-200">
                {user.purchasedPlans?.length || 0}
              </p>
              <p className="text-[10px] text-slate-400">
                {user.hasPaidPlan ? 'Enrolled Track' : 'Unenrolled'}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800/80">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Activity className="w-3 h-3 text-amber-400" />
                Registered Events
              </span>
              <p className="mt-1 font-mono text-xs font-bold text-slate-200">
                {user.registeredEvents?.length || 0}
              </p>
              <p className="text-[10px] text-slate-400">
                Webinars & Summits
              </p>
            </div>
          </div>

          {/* Enrolled Plans Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                Enrolled Flight Plans & Cohorts
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-cyan-950 text-cyan-300 border border-cyan-800">
                  {user.purchasedPlans?.length || 0}
                </span>
              </h3>
            </div>

            {user.purchasedPlans && user.purchasedPlans.length > 0 ? (
              <div className="space-y-2">
                {user.purchasedPlans.map((planKey, idx) => {
                  const planInfo = getPlanDisplayInfo(planKey);
                  const PlanIcon = planInfo.icon;
                  return (
                    <div
                      key={`${planKey}-${idx}`}
                      className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-start justify-between gap-3 hover:border-slate-700 transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-cyan-400 mt-0.5">
                          <PlanIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-mono text-xs font-bold text-white">
                            {planInfo.title}
                          </h4>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {planInfo.track}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${planInfo.badgeClass}`}
                      >
                        Enrolled
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-900/40 border border-dashed border-slate-800 text-center">
                <p className="text-xs text-slate-400">
                  No enrolled paid plans recorded for this user.
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  User is currently on the Free Explorer tier.
                </p>
              </div>
            )}
          </div>

          {/* Registered Events Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-purple-400" />
                Registered Space Summits & Events
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-purple-950 text-purple-300 border border-purple-800">
                  {user.registeredEvents?.length || 0}
                </span>
              </h3>
            </div>

            {user.registeredEvents && user.registeredEvents.length > 0 ? (
              <div className="space-y-2">
                {user.registeredEvents.map((evtKey, idx) => {
                  const evtInfo = getEventDisplayInfo(evtKey);
                  return (
                    <div
                      key={`${evtKey}-${idx}`}
                      className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-3 hover:border-slate-700 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-purple-400">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-mono text-xs font-bold text-white truncate">
                            {evtInfo.title}
                          </h4>
                          <p className="text-[11px] text-slate-400 truncate">
                            {evtInfo.category}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${evtInfo.badgeClass}`}
                      >
                        Registered
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-900/40 border border-dashed border-slate-800 text-center">
                <p className="text-xs text-slate-400">
                  No event registrations found for this disciple.
                </p>
              </div>
            )}
          </div>

          {/* Raw JSON Inspector (Collapsible) */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 overflow-hidden transition-all">
            <button
              type="button"
              onClick={() => setIsRawJsonExpanded(!isRawJsonExpanded)}
              aria-expanded={isRawJsonExpanded}
              className="w-full min-h-[44px] px-4 py-3 flex items-center justify-between hover:bg-slate-850 transition-colors text-left focus:outline-none focus:ring-1 focus:ring-cyan-500"
            >
              <div className="flex items-center gap-2">
                <Code className="w-4 h-4 text-cyan-400" />
                <span className="font-mono text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Raw User Telemetry & Data (JSON)
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <span className="text-[11px] font-mono">
                  {isRawJsonExpanded ? 'Collapse' : 'Expand'}
                </span>
                {isRawJsonExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </div>
            </button>

            {isRawJsonExpanded && (
              <div className="p-4 border-t border-slate-800 bg-slate-950/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                    Serialized Firestore User Document
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-mono flex items-center gap-1.5 transition-colors focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  >
                    {copiedJson ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy JSON</span>
                      </>
                    )}
                  </button>
                </div>
                <pre
                  tabIndex={0}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800/90 text-xs font-mono text-cyan-300 overflow-x-auto max-h-60 overflow-y-auto leading-relaxed select-text focus:outline-none focus:ring-1 focus:ring-cyan-500"
                >
                  {rawJsonString}
                </pre>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-800/80 bg-slate-900/60 flex items-center justify-between shrink-0">
          <p id="user-modal-description" className="text-[11px] text-slate-400 font-mono hidden sm:block">
            Authenticated via Firebase Quantum Veda Auth
          </p>
          <div className="flex items-center gap-2 ml-auto">
            <a
              href={`mailto:${user.email}?subject=Quantum%20Veda%20Update`}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-mono transition-all flex items-center gap-1.5 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            >
              <Mail className="w-3.5 h-3.5 text-cyan-400" />
              Send Email
            </a>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs font-mono transition-all shadow-md shadow-cyan-500/20 active:scale-95 focus:outline-none focus:ring-2 focus:ring-cyan-400"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
};

export default UserDetailModal;
