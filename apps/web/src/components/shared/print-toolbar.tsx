"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { printDocument } from "@/lib/native-print";

interface PrintToolbarProps {
  /** A dónde lleva la flecha de volver (la ficha de la orden, equipo, cotización). */
  backHref: string;
  /** Botones que van ANTES de Imprimir en la barra de abajo (p. ej. Descargar PNG). */
  extraActions?: ReactNode;
  /** Texto del botón de imprimir. Corto («Imprimir») cuando comparte la barra. */
  printLabel?: string;
}

/**
 * Barra ÚNICA de las pantallas de impresión: orden, cuenta de cobro,
 * formato de cliente, documento de cotización y etiqueta QR.
 *
 * - «Volver»: flecha flotante arriba a la izquierda. La página tiene que
 *   dejarle espacio arriba (pt-16) para que no tape el documento.
 * - Abajo: los botones en columnas del MISMO ancho, sin desplazamiento
 *   horizontal — con tres botones en fila, en el celular «Volver» quedaba
 *   cortado a la izquierda. La página deja espacio abajo (pb-24).
 *
 * Nada de esto sale en la impresión (print:hidden).
 */
export function PrintToolbar({ backHref, extraActions, printLabel = "Imprimir / Guardar PDF" }: PrintToolbarProps) {
  return (
    <>
      <Link
        href={backHref}
        aria-label="Volver"
        title="Volver"
        className="fixed top-3 left-3 z-40 flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-sm hover:bg-muted print:hidden"
      >
        <ArrowLeft className="size-5" />
      </Link>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card p-3 print:hidden">
        <div className="mx-auto grid max-w-md auto-cols-fr grid-flow-col gap-3">
          {extraActions}
          <Button type="button" size="lg" onClick={() => void printDocument()} className="min-w-0 gap-1.5">
            <Printer className="size-4 shrink-0" />
            <span className="truncate">{printLabel}</span>
          </Button>
        </div>
      </div>
    </>
  );
}
