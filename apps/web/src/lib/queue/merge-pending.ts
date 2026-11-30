import type { WorkOrder } from "@/lib/api/work-orders";
import { FIELD_BY_OPERATION_TYPE, type WorkOrderQueuedField } from "./field-operations";
import type { PendingOperation } from "./types";

/**
 * LA mezcla "orden + cambios pendientes de subir encima" — ÚNICA fuente
 * para esto en toda la app. Funciones puras: sin React, sin IndexedDB, sin
 * red, sin "use client". Quien necesite ver una orden como la ve el
 * técnico (con lo que escribió y todavía no subió) pasa por aquí:
 *
 * - Hoy, sin señal: useSyncedOrder (detalle) y useSyncedOrders (lista de
 *   Órdenes e Inicio del técnico), sobre el conjunto de trabajo guardado.
 * - Entrega 2 (con señal): la misma función sobre las órdenes que manda el
 *   servidor. Por eso es genérica en `T extends WorkOrder` (sirve igual
 *   para WorkOrder del servidor que para SyncWorkOrder del celular) y
 *   recibe los cambios como un mapa por id, sin saber de dónde salieron.
 *
 * El parche se aplica en cada lectura, nunca se graba sobre la orden
 * guardada: si el servidor o el motor de sincronización reemplazan la
 * orden mientras la operación sigue en la cola, el cambio pendiente sigue
 * encima. Los cambios salen de lib/queue/pending-changes.ts (armados desde
 * la cola completa); este archivo solo los aplica.
 */

/** Campos con un valor pendiente de subir; la última operación de cada campo gana. */
export type PendingWorkOrderPatch = Partial<Pick<WorkOrder, WorkOrderQueuedField>>;

/** Todo lo pendiente de UNA orden. */
export interface PendingOrderChanges {
  patch: PendingWorkOrderPatch;
  /** enqueuedAt de la operación pendiente más reciente de esa orden (ISO). */
  lastChangeAt: string;
}

export type PendingChangesById = ReadonlyMap<string, PendingOrderChanges>;

/** Una orden tal como la ve el técnico, más lo que tiene pendiente (null si nada). */
export interface OrderWithPending<T extends WorkOrder> {
  order: T;
  pending: PendingOrderChanges | null;
}

/**
 * Arma los cambios pendientes por orden a partir de la cola COMPLETA del
 * usuario, en orden estricto de llegada (storage.listOperations): la
 * última operación de cada campo gana, que es exactamente el orden en que
 * se subirán.
 *
 * Incluye operaciones APARTADAS (parked) a propósito: un fallo permanente
 * de subida no invalida lo que el técnico escribió en el celular — sigue
 * siendo la única copia de ese cambio hasta que el técnico lo revise en la
 * pantalla de estado de la cola (components/queue) y decida descartarlo.
 * Excepción: las REEMPLAZADAS (ver PendingOperation.superseded) — un
 * cambio posterior del mismo campo ya llegó al servidor, mostrarlas
 * taparía ese valor más nuevo con uno viejo.
 *
 * Tipos de operación que no mueven un campo de la orden (fotos, firma…
 * entregas futuras) no aportan al parche ni a lastChangeAt.
 */
export function buildPendingChanges(ops: readonly PendingOperation[]): Map<string, PendingOrderChanges> {
  const result = new Map<string, PendingOrderChanges>();
  for (const op of ops) {
    if (op.superseded) continue;
    const field = FIELD_BY_OPERATION_TYPE[op.type];
    if (!field) continue;
    const value = (op.payload as { value: unknown }).value;
    const existing = result.get(op.orderId);
    const lastChangeAt =
      existing && Date.parse(existing.lastChangeAt) > Date.parse(op.enqueuedAt)
        ? existing.lastChangeAt
        : op.enqueuedAt;
    result.set(op.orderId, {
      patch: { ...existing?.patch, [field]: value },
      lastChangeAt,
    });
  }
  return result;
}

export function withPendingChanges<T extends WorkOrder>(
  order: T,
  pending: PendingOrderChanges | null | undefined,
): OrderWithPending<T> {
  if (!pending) return { order, pending: null };
  return { order: { ...order, ...pending.patch }, pending };
}

export function withPendingChangesAll<T extends WorkOrder>(
  orders: readonly T[],
  pendingById: PendingChangesById,
): OrderWithPending<T>[] {
  return orders.map((order) => withPendingChanges(order, pendingById.get(order.id)));
}

/**
 * Última actividad de la orden: su updatedAt del servidor, o el último
 * cambio pendiente si es más nuevo. Para «lleva X días sin actualizarse» y
 * «cerradas este mes»: una orden que el técnico acaba de editar sin señal
 * no está desatendida, aunque el servidor todavía no se haya enterado.
 */
export function lastActivityAt({ order, pending }: OrderWithPending<WorkOrder>): string {
  if (!pending) return order.updatedAt;
  return Date.parse(pending.lastChangeAt) > Date.parse(order.updatedAt)
    ? pending.lastChangeAt
    : order.updatedAt;
}
