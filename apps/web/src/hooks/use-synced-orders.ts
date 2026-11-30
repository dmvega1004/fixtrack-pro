"use client";

import { useMemo } from "react";
import type { SyncWorkOrder } from "@/lib/sync/types";
import { withPendingChangesAll, type OrderWithPending } from "@/lib/queue/merge-pending";
import { usePendingChanges } from "./use-pending-changes";
import { useSyncState } from "./use-sync-state";

/**
 * Todas las órdenes del conjunto de trabajo guardado, con los cambios
 * pendientes de subir aplicados encima (withPendingChangesAll, ver
 * lib/queue/merge-pending.ts). null si todavía no hay nada guardado.
 * Para la lista de Órdenes y el Inicio del técnico sin señal.
 */
export function useSyncedOrders(): OrderWithPending<SyncWorkOrder>[] | null {
  const { workset } = useSyncState();
  const pending = usePendingChanges();
  return useMemo(
    () => (workset ? withPendingChangesAll(workset.orders, pending) : null),
    [workset, pending],
  );
}
