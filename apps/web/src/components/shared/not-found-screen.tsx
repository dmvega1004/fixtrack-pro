import Link from "next/link";
import { FileQuestion, Home } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BackButton } from "@/components/shared/back-button";
import { StatusScreen } from "@/components/shared/status-screen";

interface NotFoundScreenProps {
  fullScreen?: boolean;
}

/** «No encontramos esta página» con Volver e Ir a Inicio (ver StatusScreen). */
export function NotFoundScreen({ fullScreen = false }: NotFoundScreenProps) {
  return (
    <StatusScreen
      Icon={FileQuestion}
      title="No encontramos esta página"
      message="Puede que la dirección esté mal escrita o que la página ya no exista."
      fullScreen={fullScreen}
      actions={
        <>
          <BackButton />
          <Link href="/" className={cn(buttonVariants({ size: "lg" }), "flex-1 gap-1.5")}>
            <Home className="size-4" />
            Ir a Inicio
          </Link>
        </>
      }
    />
  );
}
