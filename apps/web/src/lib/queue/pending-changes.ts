"use client";

import { buildPendingChanges, type PendingChangesById, type PendingOrderChanges } from "./merge-pending";
import type { PendingOperation } from "./types";

export type { PendingWorkOrderPatch } from "./merge-pending";

/**
 * Estado de los cambios pendientes por orden (la mezcla "orden + cambios
 * encima" la APLICA ./merge-pending.ts; lo leen hooks/use-pending-changes.ts
 * y quienes lo usan). Vive ACÁ — en la
 * cola, no en ../sync — porque es la cola la que sabe qué campos tiene
 * pendientes cada orden y en qué orden llegaron. ../sync solo conoce el
 * conjunto de trabajo que bajó del servidor; nunca sabe de operaciones
 * encoladas, y no debería tener que enterarse.
 *
 * Deliberadamente derivado ENTERO desde la cola persistida (listOperations)
 * cada vez que la cola cambia, en vez de mantenerse incremental
 * (agregar en enqueue, restar en removeOperation): con incrementales, subir
 * la operación #1 de un campo mientras la #2 del MISMO campo sigue
 * pendiente podría borrar por error el valor de la #2 al llegarle su turno
 * de limpieza. Recalcular del origen (la tabla completa) no tiene esa
 * clase de bug, y el volumen (algunas decenas de operaciones como mucho)
 * hace que el costo sea irrelevante.
 *
 * Qué entra y qué no (apartadas sí, reemplazadas no): ver
 * buildPendingChanges en ./merge-pending.ts, que también es quien APLICA
 * los cambios sobre las órdenes.
 */
type Listener = () => void;

let changes: ReadonlyMap<string, PendingOrderChanges> = new Map();
const listeners = new Set<Listener>();

function notify(): void {
  for (const listener of listeners) listener();
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot(): PendingChangesById {
  return changes;
}

export function getServerSnapshot(): PendingChangesById {
  return changes;
}

/**
 * Se llama desde refreshStats en engine.ts, con la cola completa del
 * usuario recién leída: cualquier cambio en la cola (encolar, subir,
 * apartar, descartar) recalcula los cambios pendientes.
 */
export function applyPendingChanges(ops: readonly PendingOperation[]): void {
  changes = buildPendingChanges(ops);
  notify();
}
