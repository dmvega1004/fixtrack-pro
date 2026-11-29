import Link from "next/link";
import { ClipboardX } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/session";
import { StatusScreen } from "@/components/shared/status-screen";

/**
 * /ordenes/<id> que el servidor no devuelve (404/400 en page.tsx). Para el
 * técnico es el MISMO mensaje si la orden no existe o si existe pero ya no
 * está asignada a él — a propósito: no se le dice cuál de las dos es.
 */
export default async function OrdenNoEncontrada() {
  const session = await getSession();
  const message =
    session?.role === "TECHNICIAN"
      ? "Esta orden no existe o ya no está asignada a ti."
      : "Esta orden no existe.";

  return (
    <StatusScreen
      Icon={ClipboardX}
      title="Orden no encontrada"
      message={message}
      actions={
        <Link href="/ordenes" className={cn(buttonVariants({ size: "lg" }), "flex-1")}>
          Ir a Órdenes
        </Link>
      }
    />
  );
}
