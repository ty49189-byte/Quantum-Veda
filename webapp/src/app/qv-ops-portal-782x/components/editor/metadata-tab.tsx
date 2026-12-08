"use client";

import React from "react";
import { ExtendedEventItem, FormErrors } from "@/lib/validation/event-validation";

export interface MetadataTabProps {
  currentEvent: ExtendedEventItem;
  onChange: (updated: ExtendedEventItem) => void;
  isEditing: boolean;
  validationErrors: FormErrors;
}

export function MetadataTab({
  currentEvent,
  onChange,
  isEditing,
  validationErrors,
}: MetadataTabProps) {
  const rawDate = currentEvent.publicMetadata.date || "";
  const currentDatePart = rawDate.slice(0, 10);
  const timeMatch = rawDate.match(/[T\s](\d{2}:\d{2})/);
  const currentTimePart = timeMatch ? timeMatch[1] : "";

  const handleDateChange = (newDate: string) => {
    let combined = newDate;
    if (newDate && currentTimePart) {
      combined = `${newDate}T${currentTimePart}`;
    }
    onChange({
      ...currentEvent,
      publicMetadata: { ...currentEvent.publicMetadata, date: combined },
    });
  };

  const handleTimeChange = (newTime: string) => {
    const baseDate = currentDatePart || new Date().toISOString().slice(0, 10);
    const combined = newTime ? `${baseDate}T${newTime}` : baseDate;
    onChange({
      ...currentEvent,
      publicMetadata: { ...currentEvent.publicMetadata, date: combined },
    });
  };

  return (
    <div className="space-y-6 font-mono">
      {/* Event Identifier & Publication State */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-gray-400">
            EVENT ID (UNIQUE)
          </label>
          <input
            type="text"
            disabled={isEditing}
            value={currentEvent.id}
            onChange={(e) => onChange({ ...currentEvent, id: e.target.value })}
            required
            placeholder="ev-launch-session-01"
            className="w-full bg-black border border-white/20 px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[var(--color-plasma-orange)] disabled:opacity-50 rounded-none"
          />
          {validationErrors.id && (
            <p className="text-[10px] text-red-400">{validationErrors.id}</p>
          )}
        </div>

        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-gray-400">
            PUBLICATION STATE
          </label>
          <select
            value={currentEvent.cmsState.status}
            onChange={(e) =>
              onChange({
                ...currentEvent,
                cmsState: {
                  ...currentEvent.cmsState,
                  status: e.target.value as "Draft" | "Published" | "Archived",
                },
              })
            }
            className="w-full bg-black border border-white/20 px-3 py-2 text-xs text-white focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
          >
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
            <option value="Archived">Archived</option>
          </select>
        </div>
      </div>

      {/* Public Metadata */}
      <div className="space-y-4 border-t border-white/10 pt-4">
        <h3 className="text-xs uppercase tracking-widest text-[var(--color-plasma-orange)]">
          PUBLIC METADATA
        </h3>

        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-gray-400">
            EVENT TITLE
          </label>
          <input
            type="text"
            value={currentEvent.publicMetadata.title}
            onChange={(e) =>
              onChange({
                ...currentEvent,
                publicMetadata: { ...currentEvent.publicMetadata, title: e.target.value },
              })
            }
            required
            placeholder="e.g. MISSION VIKRAM TECHNICAL ORIENTATION"
            className="w-full bg-black border border-white/20 px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
          />
          {validationErrors.title && (
            <p className="text-[10px] text-red-400">{validationErrors.title}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* EVENT DATE */}
          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-wider text-gray-400 flex items-center justify-between">
              <span>EVENT DATE</span>
              <span className="text-[9px] text-gray-500 font-mono">YYYY-MM-DD</span>
            </label>
            <input
              type="date"
              value={currentDatePart}
              onChange={(e) => handleDateChange(e.target.value)}
              required
              className="w-full bg-black border border-white/20 px-3 py-2 text-xs text-white focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none cursor-pointer [color-scheme:dark]"
            />
            {validationErrors.date && (
              <p className="text-[10px] text-red-400">{validationErrors.date}</p>
            )}
          </div>

          {/* EVENT TIME (OPTIONAL) */}
          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-wider text-gray-400 flex items-center justify-between">
              <span>EVENT TIME</span>
              <span className="text-[9px] text-gray-500 font-mono">{currentTimePart ? "HH:mm" : "ALL DAY"}</span>
            </label>
            <div className="flex items-center gap-1">
              <input
                type="time"
                value={currentTimePart}
                onChange={(e) => handleTimeChange(e.target.value)}
                className="w-full bg-black border border-white/20 px-3 py-2 text-xs text-white focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none cursor-pointer [color-scheme:dark]"
              />
              {currentTimePart && (
                <button
                  type="button"
                  onClick={() => handleTimeChange("")}
                  title="Clear time (make all-day)"
                  className="px-2 py-2 bg-white/10 hover:bg-white/20 text-gray-300 text-[10px] border border-white/20 uppercase font-mono tracking-wider transition-colors shrink-0"
                >
                  ✕
                </button>
              )}
            </div>
            <p className="text-[9px] text-gray-500 font-mono">
              {currentTimePart ? "Concludes at this exact time" : "Active until 23:59 (all day)"}
            </p>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-wider text-gray-400">
              FORMAT
            </label>
            <input
              type="text"
              value={currentEvent.publicMetadata.format}
              onChange={(e) =>
                onChange({
                  ...currentEvent,
                  publicMetadata: { ...currentEvent.publicMetadata, format: e.target.value },
                })
              }
              placeholder="Virtual / Keynote / Workshop"
              className="w-full bg-black border border-white/20 px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-wider text-gray-400">
              LOCATION
            </label>
            <input
              type="text"
              value={currentEvent.publicMetadata.location}
              onChange={(e) =>
                onChange({
                  ...currentEvent,
                  publicMetadata: { ...currentEvent.publicMetadata, location: e.target.value },
                })
              }
              placeholder="Online (Google Meet)"
              className="w-full bg-black border border-white/20 px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-wider text-gray-400">
              SPEAKER / HOST
            </label>
            <input
              type="text"
              value={currentEvent.publicMetadata.speaker}
              onChange={(e) =>
                onChange({
                  ...currentEvent,
                  publicMetadata: { ...currentEvent.publicMetadata, speaker: e.target.value },
                })
              }
              placeholder="Quantum Veda Core Team"
              className="w-full bg-black border border-white/20 px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-wider text-gray-400">
              POSTER IMAGE URL
            </label>
            <input
              type="text"
              value={currentEvent.publicMetadata.posterImage}
              onChange={(e) =>
                onChange({
                  ...currentEvent,
                  publicMetadata: { ...currentEvent.publicMetadata, posterImage: e.target.value },
                })
              }
              placeholder="https://.../poster.png or /images/..."
              className="w-full bg-black border border-white/20 px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-gray-400">
            EVENT SUMMARY / DESCRIPTION
          </label>
          <textarea
            rows={3}
            value={currentEvent.publicMetadata.summary}
            onChange={(e) =>
              onChange({
                ...currentEvent,
                publicMetadata: { ...currentEvent.publicMetadata, summary: e.target.value },
              })
            }
            placeholder="Overview of event agenda and details..."
            className="w-full bg-black border border-white/20 px-3 py-2 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[var(--color-plasma-orange)] rounded-none resize-y"
          />
        </div>
      </div>
    </div>
  );
}
