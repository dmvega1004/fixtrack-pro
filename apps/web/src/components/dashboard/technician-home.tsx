"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, ClipboardList, QrCode, Wrench } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { WorkOrder } from "@/lib/api/work-orders";
import { WorkOrderCard } from "@/components/work-orders/work-order-card";
import { StatusChip } from "@/components/shared/status-chip";
import { formatOrderNumber } from "@/lib/format/order-number";
import { formatEquipmentSummary } from "@/lib/format/equipment-summary";
import { formatDate, formatTime, BOGOTA_TIME_ZONE } from "@/lib/format/dates";
import { useOnlineStatus } from "@/hooks/use-online-status";
import { useSyncState } from "@/hooks/use-sync-state";
import { useSyncedOrders } from "@/hooks/use-synced-orders";
import {
  buildTechnicianHomeFromDevice,
  buildTechnicianHomeFromServer,
} from "@/lib/dashboard/technician-home";
import { KpiCard } from "./kpi-card";

function formatToday(): string {
  const formatted = new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: BOGOTA_TIME_ZONE,
  }).format(new Date());
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

/**
 * Un HTML armado hace más de esto, al montarse, no salió recién del
 * servidor: lo sirvió el service worker desde la caché (sin señal o con
 * señal tan débil que la red falló). Una respuesta real llega en segundos.
 */
const CACHED_HTML_AGE_MS = 2 * 60 * 1000;

interface TechnicianHomeProps {
  name: string;
  /** Todas las órdenes del técnico, tal como las mandó el servidor al armar el HTML. */
  serverOrders: WorkOrder[];
  /** Cuándo armó el servidor este HTML (ISO). */
  renderedAt: string;
}

/**
 * Inicio del técnico. Decide de dónde salen las cifras y listas:
 *
 * - Lo del SERVIDOR (serverOrders), salvo que…
 * - …la app sepa que está sin señal, o el HTML sea viejo (de la caché) y
 *   lo guardado en el celular sea más nuevo: entonces el CONJUNTO DE
 *   TRABAJO del celular con los cambios pendientes de la cola encima
 *   (useSyncedOrders → lib/queue/merge-pending.ts). Así las cifras son de
 *   la misma hora que la franja «Sin conexión · datos de las HH:MM», y lo
 *   que el técnico cambió sin señal ya se ve aquí.
 *
 * Si el celular todavía no tiene nada guardado, se queda lo del servidor.
 * Las reglas de las dos fuentes viven en lib/dashboard/technician-home.ts.
 */
export function TechnicianHome({ name, serverOrders, renderedAt }: TechnicianHomeProps) {
  const isOnline = useOnlineStatus();
  const { workset } = useSyncState();
  const syncedOrders = useSyncedOrders();
  // Se fija al montar: lo que importa es cuán viejo llegó el HTML.
  const [mountedAt] = useState(() => Date.now());

  const htmlIsCached = mountedAt - Date.parse(renderedAt) > CACHED_HTML_AGE_MS;
  const deviceIsNewer = workset !== null && Date.parse(workset.syncedAt) > Date.parse(renderedAt);
  const useDevice = syncedOrders !== null && workset !== null && (!isOnline || (htmlIsCached && deviceIsNewer));

  const model = useDevice
    ? buildTechnicianHomeFromDevice(syncedOrders, workset.closedSummary)
    : buildTechnicianHomeFromServer(serverOrders);
  const deviceSyncedAt = useDevice ? workset.syncedAt : null;

  return (
    <div className="flex flex-1 flex-col gap-5 p-4">
      <div>
        <h1 className="text-2xl font-semibold">Hola, {name}</h1>
        {/* Del celular, no del servidor: el HTML puede venir guardado de otro día. */}
        <p className="text-sm text-muted-foreground" suppressHydrationWarning>
          {formatToday()}
        </p>
        {deviceSyncedAt && (
          <p className="mt-1 text-xs text-muted-foreground">
            Datos guardados de las {formatTime(deviceSyncedAt)}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Link
          href="/escanear"
          className="flex items-center justify-center gap-2 rounded-xl bg-primary p-5 text-center text-primary-foreground shadow-sm transition-opacity active:opacity-90"
        >
          <QrCode className="size-6" />
          <span className="text-lg font-semibold">Escanear equipo</span>
        </Link>
        <Link
          href="/ordenes/nueva"
          className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}
        >
          Nueva orden
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <KpiCard href="/ordenes" label="Asignadas" value={model.activeCount} icon={ClipboardList} />
        <KpiCard
          href="/ordenes?priority=HIGH"
          label="Prioridad alta"
          value={model.highPriorityCount}
          icon={AlertTriangle}
          tone={model.highPriorityCount > 0 ? "danger" : "default"}
        />
        <KpiCard
          href="/ordenes?status=IN_PROGRESS"
          label="En reparación"
          value={model.inProgressCount}
          icon={Wrench}
        />
        {model.closedThisMonth !== null && (
          <KpiCard
            label="Cerradas este mes"
            value={model.closedThisMonth}
            icon={CheckCircle2}
            tone="success"
          />
        )}
      </div>

      {model.stale.length > 0 && (
        <Link
          href={`/ordenes/${model.stale[0].order.id}`}
          className="flex flex-col gap-0.5 rounded-lg border-l-4 border-amber-500 bg-amber-50 p-3 dark:bg-amber-950/40"
        >
          <span className="text-sm font-medium text-amber-900 dark:text-amber-200">
            {formatOrderNumber(model.stale[0].order.orderNumber)} lleva {model.stale[0].daysSinceUpdate} días
            sin actualizarse
          </span>
          {model.stale.length > 1 && (
            <span className="text-xs text-amber-700 dark:text-amber-300">
              y {model.stale.length - 1} {model.stale.length - 1 === 1 ? "orden más" : "órdenes más"}{" "}
              estancada{model.stale.length - 1 === 1 ? "" : "s"}
            </span>
          )}
        </Link>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Mis órdenes activas</h2>
          {model.activeCount > 0 && (
            <Link href="/ordenes" className="text-sm font-medium text-primary">
              Ver todas
            </Link>
          )}
        </div>

        {model.activeCount === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border py-10 text-center">
            <p className="text-sm text-muted-foreground">
              No tienes órdenes asignadas por ahora.
            </p>
            <Link href="/escanear" className="text-sm font-medium text-primary">
              Escanea un equipo para empezar →
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {model.activePreview.map((order) => (
              <WorkOrderCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </div>

      {model.recentlyClosed !== null && (
        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">Cerradas recientemente</h2>

          {model.recentlyClosed.length === 0 ? (
            <p className="text-sm text-muted-foreground">Aún no has cerrado ninguna orden.</p>
          ) : (
            <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
              {model.recentlyClosed.map((order) => (
                <Link
                  key={order.id}
                  href={`/ordenes/${order.id}`}
                  className="flex items-center justify-between gap-3 p-3 text-sm transition-colors hover:bg-muted/50"
                >
                  <div className="flex flex-col overflow-hidden">
                    <span className="font-medium">{formatOrderNumber(order.orderNumber)}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {formatEquipmentSummary(order.equipments)} · {order.client.name}
                    </span>
                  </div>
                  <div className="flex flex-shrink-0 flex-col items-end gap-1">
                    <StatusChip status={order.status} />
                    <span className="text-xs text-muted-foreground">
                      {formatDate(order.updatedAt)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
