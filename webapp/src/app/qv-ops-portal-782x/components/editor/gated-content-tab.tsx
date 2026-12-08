"use client";

import React, { useState } from "react";
import { ExtendedEventItem, FormErrors } from "@/lib/validation/event-validation";

export interface GatedContentTabProps {
  currentEvent: ExtendedEventItem;
  onChange: (updated: ExtendedEventItem) => void;
  validationErrors: FormErrors;
}

export function GatedContentTab({
  currentEvent,
  onChange,
  validationErrors,
}: GatedContentTabProps) {
  const [accordionOpen, setAccordionOpen] = useState({
    meeting: true,
    community: false,
    recording: false,
    resources: false,
  });

  const handleResourceChange = (idx: number, field: "title" | "url", val: string) => {
    const prevResources = [...(currentEvent.gatedContent?.resources || [])];
    if (prevResources[idx]) {
      prevResources[idx] = { ...prevResources[idx], [field]: val };
      onChange({
        ...currentEvent,
        gatedContent: {
          ...currentEvent.gatedContent!,
          resources: prevResources,
        },
      });
    }
  };

  const handleRemoveResource = (idx: number) => {
    const prevResources = [...(currentEvent.gatedContent?.resources || [])];
    prevResources.splice(idx, 1);
    onChange({
      ...currentEvent,
      gatedContent: {
        ...currentEvent.gatedContent!,
        resources: prevResources,
      },
    });
  };

  const handleAddResource = () => {
    const prevResources = currentEvent.gatedContent?.resources || [];
    onChange({
      ...currentEvent,
      gatedContent: {
        ...currentEvent.gatedContent!,
        resources: [...prevResources, { title: "", url: "" }],
      },
    });
  };

  return (
    <div className="space-y-3 border-t border-white/10 pt-4 font-mono">
      <div className="flex items-center justify-between">
        <h3 className="text-xs uppercase tracking-widest text-[var(--color-plasma-orange)]">
          GATED CONTENT
        </h3>
        <span className="text-[10px] text-gray-500 uppercase tracking-widest">
          REVEALED ONLY TO REGISTERED USERS
        </span>
      </div>

      {/* 1. Live Meeting Section */}
      <div className="border border-white/10 bg-black/40">
        <button
          type="button"
          onClick={() =>
            setAccordionOpen((prev) => ({ ...prev, meeting: !prev.meeting }))
          }
          className="w-full px-4 py-3 text-left flex items-center justify-between text-xs uppercase tracking-wider font-bold text-white hover:bg-white/5 cursor-pointer"
        >
          <span>1. LIVE MEETING LINK</span>
          <span className="font-mono text-[10px] text-[var(--color-plasma-orange)]">
            {accordionOpen.meeting ? "[-] COLLAPSE" : "[+] EXPAND"}
          </span>
        </button>
        {accordionOpen.meeting && (
          <div className="p-4 border-t border-white/10 space-y-3">
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-gray-400">
                MEETING URL (e.g. GOOGLE MEET / ZOOM)
              </label>
              <input
                type="url"
                value={currentEvent.gatedContent?.meetingUrl || ""}
                onChange={(e) =>
                  onChange({
                    ...currentEvent,
                    gatedContent: {
                      ...currentEvent.gatedContent!,
                      meetingUrl: e.target.value,
                    },
                  })
                }
                placeholder="https://meet.google.com/xxx-xxxx-xxx"
                className="w-full bg-black border border-white/20 px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
              />
              {validationErrors.meetingUrl && (
                <p className="text-[10px] text-red-400">{validationErrors.meetingUrl}</p>
              )}
            </div>

            <div className="flex items-center gap-3 pt-1">
              <input
                id="meetingNoteFallback-toggle"
                type="checkbox"
                checked={currentEvent.gatedContent?.meetingNoteFallback ?? true}
                onChange={(e) =>
                  onChange({
                    ...currentEvent,
                    gatedContent: {
                      ...currentEvent.gatedContent!,
                      meetingNoteFallback: e.target.checked,
                    },
                  })
                }
                className="w-4 h-4 accent-[var(--color-plasma-orange)] rounded-none cursor-pointer"
              />
              <label
                htmlFor="meetingNoteFallback-toggle"
                className="text-xs uppercase tracking-wider text-gray-300 cursor-pointer"
              >
                SHOW FALLBACK NOTE WHEN URL IS NOT YET POSTED
              </label>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-gray-500">
                FALLBACK NOTE TEXT
              </label>
              <input
                type="text"
                value={currentEvent.gatedContent?.meetingNote || ""}
                onChange={(e) =>
                  onChange({
                    ...currentEvent,
                    gatedContent: {
                      ...currentEvent.gatedContent!,
                      meetingNote: e.target.value,
                    },
                  })
                }
                className="w-full bg-black border border-white/10 px-3 py-2 text-xs text-gray-300 rounded-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* 2. Community Section */}
      <div className="border border-white/10 bg-black/40">
        <button
          type="button"
          onClick={() =>
            setAccordionOpen((prev) => ({ ...prev, community: !prev.community }))
          }
          className="w-full px-4 py-3 text-left flex items-center justify-between text-xs uppercase tracking-wider font-bold text-white hover:bg-white/5 cursor-pointer"
        >
          <span>2. VIP COMMUNITY CHANNEL</span>
          <span className="font-mono text-[10px] text-[var(--color-plasma-orange)]">
            {accordionOpen.community ? "[-] COLLAPSE" : "[+] EXPAND"}
          </span>
        </button>
        {accordionOpen.community && (
          <div className="p-4 border-t border-white/10 space-y-3">
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-gray-400">
                COMMUNITY URL (e.g. WHATSAPP VIP / DISCORD)
              </label>
              <input
                type="url"
                value={currentEvent.gatedContent?.communityUrl || ""}
                onChange={(e) =>
                  onChange({
                    ...currentEvent,
                    gatedContent: {
                      ...currentEvent.gatedContent!,
                      communityUrl: e.target.value,
                    },
                  })
                }
                placeholder="https://chat.whatsapp.com/..."
                className="w-full bg-black border border-white/20 px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
              />
              {validationErrors.communityUrl && (
                <p className="text-[10px] text-red-400">{validationErrors.communityUrl}</p>
              )}
            </div>

            <div className="flex items-center gap-3 pt-1">
              <input
                id="communityNoteFallback-toggle"
                type="checkbox"
                checked={currentEvent.gatedContent?.communityNoteFallback ?? false}
                onChange={(e) =>
                  onChange({
                    ...currentEvent,
                    gatedContent: {
                      ...currentEvent.gatedContent!,
                      communityNoteFallback: e.target.checked,
                    },
                  })
                }
                className="w-4 h-4 accent-[var(--color-plasma-orange)] rounded-none cursor-pointer"
              />
              <label
                htmlFor="communityNoteFallback-toggle"
                className="text-xs uppercase tracking-wider text-gray-300 cursor-pointer"
              >
                SHOW FALLBACK NOTE WHEN CHANNEL IS PENDING
              </label>
            </div>
          </div>
        )}
      </div>

      {/* 3. Recording Section */}
      <div className="border border-white/10 bg-black/40">
        <button
          type="button"
          onClick={() =>
            setAccordionOpen((prev) => ({ ...prev, recording: !prev.recording }))
          }
          className="w-full px-4 py-3 text-left flex items-center justify-between text-xs uppercase tracking-wider font-bold text-white hover:bg-white/5 cursor-pointer"
        >
          <span>3. ARCHIVAL RECORDING</span>
          <span className="font-mono text-[10px] text-[var(--color-plasma-orange)]">
            {accordionOpen.recording ? "[-] COLLAPSE" : "[+] EXPAND"}
          </span>
        </button>
        {accordionOpen.recording && (
          <div className="p-4 border-t border-white/10 space-y-3">
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-gray-400">
                RECORDING STREAM URL
              </label>
              <input
                type="url"
                value={currentEvent.gatedContent?.recordingUrl || ""}
                onChange={(e) =>
                  onChange({
                    ...currentEvent,
                    gatedContent: {
                      ...currentEvent.gatedContent!,
                      recordingUrl: e.target.value,
                    },
                  })
                }
                placeholder="https://drive.google.com/... or https://youtube.com/..."
                className="w-full bg-black border border-white/20 px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
              />
              {validationErrors.recordingUrl && (
                <p className="text-[10px] text-red-400">{validationErrors.recordingUrl}</p>
              )}
            </div>

            <div className="flex items-center gap-3 pt-1">
              <input
                id="recordingNoteFallback-toggle"
                type="checkbox"
                checked={currentEvent.gatedContent?.recordingNoteFallback ?? false}
                onChange={(e) =>
                  onChange({
                    ...currentEvent,
                    gatedContent: {
                      ...currentEvent.gatedContent!,
                      recordingNoteFallback: e.target.checked,
                    },
                  })
                }
                className="w-4 h-4 accent-[var(--color-plasma-orange)] rounded-none cursor-pointer"
              />
              <label
                htmlFor="recordingNoteFallback-toggle"
                className="text-xs uppercase tracking-wider text-gray-300 cursor-pointer"
              >
                SHOW FALLBACK NOTE DURING POST-SESSION PROCESSING
              </label>
            </div>
          </div>
        )}
      </div>

      {/* 4. Resources Section */}
      <div className="border border-white/10 bg-black/40">
        <button
          type="button"
          onClick={() =>
            setAccordionOpen((prev) => ({ ...prev, resources: !prev.resources }))
          }
          className="w-full px-4 py-3 text-left flex items-center justify-between text-xs uppercase tracking-wider font-bold text-white hover:bg-white/5 cursor-pointer"
        >
          <span>4. SESSION RESOURCES & SLIDES</span>
          <span className="font-mono text-[10px] text-[var(--color-plasma-orange)]">
            {accordionOpen.resources ? "[-] COLLAPSE" : "[+] EXPAND"}
          </span>
        </button>
        {accordionOpen.resources && (
          <div className="p-4 border-t border-white/10 space-y-4">
            <div className="space-y-3">
              {(currentEvent.gatedContent?.resources || []).map((res, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={res.title}
                    onChange={(e) => handleResourceChange(idx, "title", e.target.value)}
                    placeholder="Document Title (e.g. Session Slides.pdf)"
                    className="flex-1 bg-black border border-white/20 px-3 py-2 text-xs text-white rounded-none"
                  />
                  <input
                    type="url"
                    value={res.url}
                    onChange={(e) => handleResourceChange(idx, "url", e.target.value)}
                    placeholder="Download URL"
                    className="flex-1 bg-black border border-white/20 px-3 py-2 text-xs text-white rounded-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveResource(idx)}
                    className="px-3 py-2 border border-red-500/50 text-red-400 hover:bg-red-500 hover:text-black text-[10px] uppercase rounded-none cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={handleAddResource}
                className="px-4 py-2 border border-white/20 text-xs uppercase tracking-wider text-white hover:border-[var(--color-plasma-orange)] rounded-none cursor-pointer"
              >
                Add Resource
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
