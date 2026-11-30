"use client";

import type { SyncWorkOrder } from "@/lib/sync/types";
import { withPendingChanges } from "@/lib/queue/merge-pending";
import { usePendingChanges } from "./use-pending-changes";
import { useSyncState } from "./use-sync-state";

/**
 * Busca una orden por id dentro del conjunto de trabajo guardado, CON los
 * cambios pendientes de subir aplicados encima (withPendingChanges, ver
 * lib/queue/merge-pending.ts — la única fuente de esa mezcla). Cualquier
 * pantalla que necesite el detalle de una orden sin señal pasa por acá;
 * las listas usan useSyncedOrders.
 *
 * Sigue siendo cierto después de que el motor de sincronización reemplace
 * el conjunto de trabajo con datos frescos del servidor mientras la
 * operación sigue subiendo: el parche se aplica en cada lectura, no se
 * "graba" sobre el conjunto de trabajo guardado.
 */
export function useSyncedOrder(orderId: string): SyncWorkOrder | null {
  const { workset } = useSyncState();
  const pending = usePendingChanges();
  const order = workset?.orders.find((o) => o.id === orderId) ?? null;
  if (!order) return null;
  return withPendingChanges(order, pending.get(orderId)).order;
}
