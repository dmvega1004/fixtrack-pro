import type { WorkOrder } from "@/lib/api/work-orders";
import type { SyncClosedSummary } from "@/lib/sync/types";
import { BOGOTA_TIME_ZONE } from "@/lib/format/dates";
import { lastActivityAt, type OrderWithPending } from "@/lib/queue/merge-pending";
import {
  filterActiveOrders,
  filterByStatus,
  filterHighPriorityActive,
  sortActiveOrdersByUrgency,
  staleActiveOrders,
  type StaleOrder,
} from "./summary";

/**
 * Lo que muestra el Inicio del técnico, calculado desde DOS fuentes posibles
 * con las mismas reglas:
 *
 * - buildTechnicianHomeFromServer: las órdenes que manda el servidor (con
 *   señal, todas las del técnico, incluidas las entregadas).
 * - buildTechnicianHomeFromDevice: el conjunto de trabajo guardado en el
 *   celular CON los cambios pendientes de la cola encima (ver
 *   lib/queue/merge-pending.ts), más el resumen opcional de entregadas.
 *
 * Funciones puras (sin React ni red): se prueban sin navegador.
 */

export const ACTIVE_ORDERS_PREVIEW_LIMIT = 5;
export const RECENTLY_CLOSED_LIMIT = 5;
export const STALE_THRESHOLD_DAYS = 5;

export interface TechnicianHomeModel {
  activeCount: number;
  highPriorityCount: number;
  inProgressCount: number;
  activePreview: WorkOrder[];
  stale: StaleOrder[];
  /** null = no se sabe (celular sin resumen de entregadas): el bloque se oculta. */
  closedThisMonth: number | null;
  /** null = no se sabe: el bloque se oculta. */
  recentlyClosed: WorkOrder[] | null;
}

const monthFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: BOGOTA_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
});

/** "YYYY-MM" del mes en Bogotá — no el del servidor (UTC en Vercel) ni el del celular. */
export function bogotaMonthKey(date: Date | string): string {
  return monthFormatter.format(typeof date === "string" ? new Date(date) : date).slice(0, 7);
}

function isClosed(order: WorkOrder): boolean {
  return order.status === "COMPLETED" || order.status === "DELIVERED";
}

function byUpdatedAtDesc(a: WorkOrder, b: WorkOrder): number {
  return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
}

/** Partes que salen igual de cualquier fuente (sin las cerradas). */
function buildOpenPart(orders: WorkOrder[], now: Date) {
  return {
    activeCount: filterActiveOrders(orders).length,
    highPriorityCount: filterHighPriorityActive(orders).length,
    inProgressCount: filterByStatus(orders, "IN_PROGRESS").length,
    activePreview: sortActiveOrdersByUrgency(orders).slice(0, ACTIVE_ORDERS_PREVIEW_LIMIT),
    stale: staleActiveOrders(orders, STALE_THRESHOLD_DAYS, now),
  };
}

/** Con señal: todas las órdenes del técnico tal como las manda el servidor. */
export function buildTechnicianHomeFromServer(
  orders: WorkOrder[],
  now: Date = new Date(),
): TechnicianHomeModel {
  const month = bogotaMonthKey(now);
  const closed = orders.filter(isClosed);
  return {
    ...buildOpenPart(orders, now),
    closedThisMonth: closed.filter((order) => bogotaMonthKey(order.updatedAt) === month).length,
    recentlyClosed: [...closed].sort(byUpdatedAtDesc).slice(0, RECENTLY_CLOSED_LIMIT),
  };
}

/**
 * Sin señal (o con HTML viejo): conjunto de trabajo + cambios pendientes.
 *
 * Los cálculos usan la ÚLTIMA ACTIVIDAD de cada orden (lastActivityAt: el
 * último cambio pendiente si es más nuevo que su updatedAt), así que una
 * orden editada sin señal no sale como estancada, y una que el técnico
 * pasó a terminada hoy cuenta en «cerradas este mes». Lo que se MUESTRA
 * (tarjetas, enlaces) es la orden con los cambios encima, sin tocar su
 * updatedAt.
 *
 * Cerradas: las terminadas/entregadas del celular (incluye las que el
 * técnico cerró sin señal) más las entregadas del resumen. No se cuentan
 * dos veces: las entregadas nunca vienen en el conjunto de trabajo, y si
 * una aparece en los dos lados (entregada sin señal desde el celular) gana
 * la del celular. Si el resumen es de otro mes, sus entregadas no cuentan
 * para este (0 es lo correcto hasta la próxima sincronización). Sin
 * resumen (conjunto guardado por una versión anterior): null → se ocultan.
 */
export function buildTechnicianHomeFromDevice(
  orders: readonly OrderWithPending<WorkOrder>[],
  closedSummary: SyncClosedSummary | undefined,
  now: Date = new Date(),
): TechnicianHomeModel {
  const shown = new Map(orders.map((entry) => [entry.order.id, entry.order]));
  // Copias SOLO para calcular: updatedAt = última actividad.
  const forCalc = orders.map((entry) => ({ ...entry.order, updatedAt: lastActivityAt(entry) }));
  const open = buildOpenPart(forCalc, now);
  const toShown = (order: WorkOrder) => shown.get(order.id) ?? order;

  const base = {
    ...open,
    activePreview: open.activePreview.map(toShown),
    stale: open.stale.map((entry) => ({ ...entry, order: toShown(entry.order) })),
  };

  if (!closedSummary) {
    return { ...base, closedThisMonth: null, recentlyClosed: null };
  }

  const month = bogotaMonthKey(now);
  const closedOnDevice = forCalc.filter(isClosed);
  const deliveredFromSummary = closedSummary.month === month ? closedSummary.deliveredThisMonth : 0;
  const closedThisMonth =
    closedOnDevice.filter((order) => bogotaMonthKey(order.updatedAt) === month).length +
    deliveredFromSummary;

  const recentlyClosed = [
    ...closedOnDevice,
    ...closedSummary.recentlyDelivered.filter((order) => !shown.has(order.id)),
  ]
    .sort(byUpdatedAtDesc)
    .slice(0, RECENTLY_CLOSED_LIMIT)
    .map(toShown);

  return { ...base, closedThisMonth, recentlyClosed };
}

/**
 * Resumen de entregadas para el payload de sincronización (servidor), a
 * partir de TODAS las entregadas del técnico.
 */
export function buildClosedSummary(delivered: WorkOrder[], now: Date = new Date()): SyncClosedSummary {
  const month = bogotaMonthKey(now);
  return {
    month,
    deliveredThisMonth: delivered.filter((order) => bogotaMonthKey(order.updatedAt) === month).length,
    recentlyDelivered: [...delivered].sort(byUpdatedAtDesc).slice(0, RECENTLY_CLOSED_LIMIT),
  };
}
