import Image from "next/image";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatusScreenProps {
  Icon: LucideIcon;
  title?: string;
  message: string;
  /** Botones o enlaces, en el orden en que se muestran. */
  actions: ReactNode;
  /**
   * true: ocupa toda la pantalla (fuera del panel, sin menú alrededor).
   * false: llena solo el espacio del contenido dentro del panel.
   */
  fullScreen?: boolean;
}

/**
 * Pantalla común de «algo salió mal / no está»: la usan los not-found.tsx
 * y todos los error.tsx, para que se vean iguales en todas partes.
 *
 * Colores FIJOS de la marca (fondo #FAFAFA, texto oscuro), no los del
 * sistema: la 404 por defecto de Next salía negra en un celular en modo
 * oscuro. La app no tiene tema oscuro, así que esta pantalla tampoco.
 */
export function StatusScreen({ Icon, title, message, actions, fullScreen = false }: StatusScreenProps) {
  return (
    <div
      className={cn(
        "flex flex-1 flex-col items-center justify-center gap-4 bg-[#FAFAFA] p-6 text-center text-slate-800 [color-scheme:light]",
        fullScreen && "min-h-svh",
      )}
    >
      <Image
        src="/brand/logo-sm.png"
        alt="FixTrack Pro"
        width={140}
        height={32}
        unoptimized
        className="h-8 w-auto opacity-80"
      />
      <div className="flex size-12 items-center justify-center rounded-full bg-slate-200/70 text-slate-500">
        <Icon className="size-6" />
      </div>
      <div className="flex max-w-sm flex-col gap-1">
        {title && <h1 className="text-lg font-semibold">{title}</h1>}
        <p className={cn("text-sm", title ? "text-slate-500" : "font-medium")}>{message}</p>
      </div>
      <div className="flex w-full max-w-xs flex-col gap-2 sm:max-w-sm sm:flex-row sm:justify-center [&>*]:h-11">
        {actions}
      </div>
    </div>
  );
}
