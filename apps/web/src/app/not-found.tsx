import type { Metadata } from "next";
import { NotFoundScreen } from "@/components/shared/not-found-screen";

export const metadata: Metadata = { title: "Página no encontrada · FixTrack Pro" };

/**
 * 404 de cualquier dirección que no existe (y de notFound() fuera del
 * panel: pantallas de impresión, etiqueta QR). Reemplaza la de Next, que
 * salía negra en un celular en modo oscuro y sin ningún botón.
 */
export default function NotFound() {
  return <NotFoundScreen fullScreen />;
}
