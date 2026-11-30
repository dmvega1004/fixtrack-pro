"use client";

import { useSyncExternalStore } from "react";
import { getServerSnapshot, getSnapshot, subscribe } from "@/lib/queue/pending-changes";
import type { PendingChangesById } from "@/lib/queue/merge-pending";

/**
 * Cambios pendientes de subir, por orden (ver lib/queue/pending-changes.ts).
 * Se aplican con withPendingChanges / withPendingChangesAll de
 * lib/queue/merge-pending.ts — nunca a mano.
 */
export function usePendingChanges(): PendingChangesById {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
