"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { describeError } from "@/lib/errors/describe-error";
import { StatusScreen } from "@/components/shared/status-screen";

interface SectionErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
  /** true solo en app/error.tsx: fuera del panel, ocupa toda la pantalla. */
  fullScreen?: boolean;
}

/**
 * El ÚNICO cuerpo de todos los error.tsx de la app (raíz, panel y cada
 * sección), con el mismo estilo que las páginas 404 (ver StatusScreen).
 * Reintentar solo vuelve a renderizar el segmento donde ocurrió el error,
 * no la pantalla completa. El mensaje distingue sin conexión / tiempo
 * agotado / error del servidor — ver lib/errors/describe-error.
 */
export function SectionError({ error, reset, fullScreen = false }: SectionErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const { Icon, message } = describeError(error.digest);

  return (
    <StatusScreen
      Icon={Icon}
      message={message}
      fullScreen={fullScreen}
      actions={
        <Button size="lg" className="flex-1" onClick={() => reset()}>
          Reintentar
        </Button>
      }
    />
  );
}
