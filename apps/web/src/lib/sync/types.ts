import type { WorkOrder } from "@/lib/api/work-orders";
import type { Attachment } from "@/lib/api/attachments";
import type { WorkOrderPartsSummary } from "@/lib/api/work-order-parts";

/**
 * Forma exacta de GET /api/sincronizacion — fuente única para el route
 * handler (servidor) y el motor de sincronización (cliente). Todas las
 * importaciones de este archivo deben ser `import type`: no tiene ningún
 * export en tiempo de ejecución, así que se puede importar sin riesgo
 * desde código de cliente aunque WorkOrder/Attachment/WorkOrderPartsSummary
 * vengan de módulos server-only (serverFetch) — el tipo se borra al
 * compilar, el código que lo arrastra no.
 */
export interface SyncWorkOrder extends WorkOrder {
  photos: Attachment[];
  parts: WorkOrderPartsSummary;
}

/**
 * Lo que el Inicio del técnico necesita de las órdenes ENTREGADAS, que no
 * vienen en `orders` (el conjunto de trabajo solo trae las no terminales).
 * Las COMPLETED sí vienen en `orders` y se cuentan desde ahí, con los
 * cambios pendientes encima (ver lib/dashboard/technician-home.ts).
 */
export interface SyncClosedSummary {
  /** Mes de Bogotá ("YYYY-MM") en que se contó `deliveredThisMonth`. */
  month: string;
  /** Entregadas (DELIVERED) del técnico con updatedAt en `month`. */
  deliveredThisMonth: number;
  /** Las 5 entregadas más recientes del técnico, la más nueva primero. */
  recentlyDelivered: WorkOrder[];
}

export interface SyncPayload {
  syncedAt: string;
  payloadVersion: number;
  orders: SyncWorkOrder[];
  /**
   * OPCIONAL a propósito, SIN subir SYNC_PAYLOAD_VERSION: subirla haría que
   * bootstrap() descartara el conjunto de trabajo guardado antes de
   * sincronizar, y un técnico con señal débil se quedaría sin nada para
   * trabajar sin señal. Falta en lo guardado por versiones anteriores y en
   * la sincronización de ADMIN/COORDINATOR (su Inicio no lo usa). Sin él,
   * el Inicio del técnico sin señal oculta «Cerradas este mes» y «Cerradas
   * recientemente» hasta la primera sincronización que lo traiga.
   */
  closedSummary?: SyncClosedSummary;
}
