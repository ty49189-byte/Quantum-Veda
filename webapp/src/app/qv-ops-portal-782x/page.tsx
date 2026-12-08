"use client";

import React, { useState } from "react";
import { useOpsAuth } from "./hooks/use-ops-auth";
import { useOpsEvents, DEFAULT_EVENT } from "./hooks/use-ops-events";
import { useOpsPlans } from "./hooks/use-ops-plans";
import { PortalAuthGuard } from "./components/portal-auth-guard";
import { PortalMetricsHeader } from "./components/portal-metrics";
import { PortalFilterBar } from "./components/portal-filter-bar";
import { PortalEventCard } from "./components/portal-event-card";
import { PortalDeleteDialog } from "./components/portal-delete-dialog";
import { PortalEditorModal } from "./components/editor/portal-editor-modal";
import { PortalPlansManager } from "./components/portal-plans-manager";
import {
  validateEventForm,
  FormErrors,
  ExtendedEventItem,
} from "@/lib/validation/event-validation";

export default function QvOpsPortalPage() {
  const {
    isAuthenticated,
    adminKey,
    passwordInput,
    setPasswordInput,
    authError,
    isVerifying,
    handleAuthenticate,
    handleSignOut,
  } = useOpsAuth();

  const [activeSection, setActiveSection] = useState<"events" | "plans">("events");

  const {
    filteredEvents,
    activeTab,
    setActiveTab,
    searchFilter,
    setSearchFilter,
    counts,
    fetchAdminEvents,
    saveEvent,
    deleteEvent,
  } = useOpsEvents(isAuthenticated, adminKey);

  const {
    plans,
    isLoading: isPlansLoading,
    isSaving: isPlanSaving,
    metrics: plansMetrics,
    fetchAdminPlans,
    updatePlan,
  } = useOpsPlans(isAuthenticated, adminKey);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentEvent, setCurrentEvent] = useState<ExtendedEventItem>(DEFAULT_EVENT);
  const [eventToDelete, setEventToDelete] = useState<ExtendedEventItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<FormErrors>({});

  const notify = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => {
      setActionNotice(null);
    }, 4000);
  };

  const openCreateModal = () => {
    const generatedId = `ev-${Date.now().toString(36)}`;
    setCurrentEvent({
      ...DEFAULT_EVENT,
      id: generatedId,
      cmsState: {
        ...DEFAULT_EVENT.cmsState,
        lastModified: new Date().toISOString(),
      },
      publicMetadata: { ...DEFAULT_EVENT.publicMetadata },
      pricing: { ...DEFAULT_EVENT.pricing },
      gatedContent: {
        ...DEFAULT_EVENT.gatedContent!,
        resources: [],
      },
    });
    setValidationErrors({});
    setIsEditing(false);
    setIsModalOpen(true);
  };

  const openEditModal = (event: ExtendedEventItem) => {
    const cloned: ExtendedEventItem = JSON.parse(JSON.stringify(event));
    if (!cloned.gatedContent) {
      cloned.gatedContent = { ...DEFAULT_EVENT.gatedContent! };
    }
    setCurrentEvent(cloned);
    setValidationErrors({});
    setIsEditing(true);
    setIsModalOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationResult = validateEventForm(currentEvent);
    if (!validationResult.isValid) {
      setValidationErrors(validationResult.errors);
      notify("VALIDATION ERROR: Please review and fix highlighted fields before saving.");
      return;
    }

    setValidationErrors({});
    setIsSubmitting(true);
    const updatedPayload: ExtendedEventItem = {
      ...currentEvent,
      cmsState: {
        ...currentEvent.cmsState,
        lastModified: new Date().toISOString(),
      },
      pricing: {
        ...currentEvent.pricing,
        cost: currentEvent.pricing.isFree ? 0 : Number(currentEvent.pricing.cost),
        capacity: Number(currentEvent.pricing.capacity),
        seatsSold: Number(currentEvent.pricing.seatsSold) || 0,
      },
    };

    try {
      await saveEvent(updatedPayload);
      notify(isEditing ? `UPDATED EVENT: ${updatedPayload.id}` : `CREATED EVENT: ${updatedPayload.id}`);
      setIsModalOpen(false);
    } catch (err: unknown) {
      const error = err as Error;
      console.error("Save event failed:", error);
      alert(`Error saving event: ${error?.message || "Unknown error"}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!eventToDelete) return;
    setIsDeleting(true);
    try {
      await deleteEvent(eventToDelete.id);
      notify(`DELETED EVENT: ${eventToDelete.id}`);
      setEventToDelete(null);
    } catch (err: unknown) {
      const error = err as Error;
      console.error("Delete event failed:", error);
      alert(`Error deleting event: ${error?.message || "Unknown error"}`);
    } finally {
      setIsDeleting(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <PortalAuthGuard
        passwordInput={passwordInput}
        setPasswordInput={setPasswordInput}
        authError={authError}
        isVerifying={isVerifying}
        onAuthenticate={(e) => handleAuthenticate(e, fetchAdminEvents)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-black text-white selection:bg-[var(--color-plasma-orange)] selection:text-white font-mono">
      <meta name="robots" content="noindex, nofollow" />

      {/* Header and Switcher */}
      <PortalMetricsHeader
        onCreateEvent={openCreateModal}
        onSignOut={handleSignOut}
        actionNotice={actionNotice}
        activeSection={activeSection}
        onSectionChange={setActiveSection}
      />

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 relative z-10 space-y-8">
        {activeSection === "events" ? (
          <>
            <PortalFilterBar
              activeTab={activeTab}
              onTabChange={setActiveTab}
              searchFilter={searchFilter}
              onSearchChange={setSearchFilter}
              counts={counts}
            />

            {/* Event Cards Grid */}
            {filteredEvents.length === 0 ? (
              <div className="p-12 border border-white/10 bg-black text-center space-y-3">
                <p className="text-sm uppercase tracking-widest text-gray-400">
                  NO EVENTS REGISTERED IN THIS CATEGORY
                </p>
                <p className="text-xs text-gray-600">
                  Click &quot;Create Event&quot; to initialize a new live session or adjust filters.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {filteredEvents.map((event) => (
                  <PortalEventCard
                    key={event.id}
                    event={event}
                    onEdit={openEditModal}
                    onDelete={setEventToDelete}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          /* Plans & Memberships Management View */
          <PortalPlansManager
            plans={plans}
            metrics={plansMetrics}
            isLoading={isPlansLoading}
            isSaving={isPlanSaving}
            onUpdatePlan={updatePlan}
            onRefresh={() => fetchAdminPlans(adminKey)}
            notify={notify}
          />
        )}
      </main>

      {/* Deletion Dialog */}
      <PortalDeleteDialog
        eventToDelete={eventToDelete}
        onClose={() => setEventToDelete(null)}
        onConfirm={handleDeleteEvent}
        isDeleting={isDeleting}
      />

      {/* Event Creator / Editor Modal */}
      <PortalEditorModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        currentEvent={currentEvent}
        onChange={setCurrentEvent}
        onSubmit={handleSaveEvent}
        isEditing={isEditing}
        isSubmitting={isSubmitting}
        validationErrors={validationErrors}
      />
    </div>
  );
}
