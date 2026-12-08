"use client";

import React from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ExtendedEventItem } from "@/lib/validation/event-validation";

export interface PortalDeleteDialogProps {
  eventToDelete: ExtendedEventItem | null;
  onClose: () => void;
  onConfirm: () => void;
  isDeleting: boolean;
}

export function PortalDeleteDialog({
  eventToDelete,
  onClose,
  onConfirm,
  isDeleting,
}: PortalDeleteDialogProps) {
  if (!eventToDelete) return null;

  return (
    <ConfirmDialog
      isOpen={Boolean(eventToDelete)}
      onClose={onClose}
      onConfirm={onConfirm}
      title="CONFIRM DELETION"
      description={`This will permanently delete "${eventToDelete.id}" from the database. This action cannot be undone.`}
      confirmLabel="Delete Event"
      cancelLabel="Cancel"
      isDestructive={true}
      isLoading={isDeleting}
    />
  );
}
