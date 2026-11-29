"use client";

import { useState } from "react";
import { toPng } from "html-to-image";
import { toast } from "sonner";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PrintToolbar } from "@/components/shared/print-toolbar";
import { saveImage } from "@/lib/native-share";

interface PrintLabelActionsProps {
  equipmentId: string;
  brand: string;
  model: string;
  qrCode: string;
}

function slugifyForFilename(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9-_]/g, "");
}

export function PrintLabelActions({
  equipmentId,
  brand,
  model,
  qrCode,
}: PrintLabelActionsProps) {
  const [isDownloading, setIsDownloading] = useState(false);

  async function handleDownload() {
    const node = document.getElementById("equipment-label-card");
    if (!node) return;

    setIsDownloading(true);
    try {
      // PNG obligatorio: JPG comprime con pérdida y degrada los módulos del
      // QR hasta hacerlo ilegible. pixelRatio 3 para que quede nítido incluso
      // impreso en papel adhesivo pequeño.
      const dataUrl = await toPng(node, {
        pixelRatio: 3,
        backgroundColor: "#ffffff",
        cacheBust: true,
      });

      const reference = qrCode.slice(0, 8).toUpperCase();
      const filename = `Etiqueta-${slugifyForFilename(brand)}-${slugifyForFilename(model)}-${reference}.png`;

      const result = await saveImage(dataUrl, filename);
      if (result === "app-update-required") {
        toast.info(
          "Para compartir la etiqueta necesitas actualizar la aplicación. Mientras tanto puedes usar Imprimir.",
          { duration: 8000 },
        );
      }
    } catch {
      toast.error("No se pudo generar la imagen de la etiqueta");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <PrintToolbar
      backHref={`/equipos/${equipmentId}`}
      printLabel="Imprimir"
      extraActions={
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={handleDownload}
          disabled={isDownloading}
          className="min-w-0 gap-1.5"
        >
          {isDownloading ? (
            <Loader2 className="size-4 shrink-0 animate-spin" />
          ) : (
            <Download className="size-4 shrink-0" />
          )}
          <span className="truncate">Descargar PNG</span>
        </Button>
      }
    />
  );
}
