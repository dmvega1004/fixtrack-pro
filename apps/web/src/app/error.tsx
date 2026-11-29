"use client";

import { SectionError } from "@/components/shared/section-error";

interface RootErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * error.tsx de un segmento NO atrapa los errores de su propio layout.tsx
 * (solo los de sus páginas/segmentos hijos) — y (dashboard)/layout.tsx hace
 * una verificación en vivo contra el backend (getCurrentUser) en TODA
 * ruta del dashboard. Sin este boundary a nivel raíz, una falla de red en
 * ese chequeo puntual escapaba a la pantalla de error genérica de Next en
 * vez de mostrar el mensaje de sin conexión / tiempo agotado.
 */
export default function RootError({ error, reset }: RootErrorProps) {
  return <SectionError error={error} reset={reset} fullScreen />;
}
