"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BackButtonProps {
  /** A dónde ir si no hay página anterior (se abrió directo, desde un enlace). */
  fallbackHref?: string;
  className?: string;
}

/**
 * «Volver» a la página anterior. Si esta es la primera página de la
 * pestaña o de la app (no hay a dónde volver), va a `fallbackHref`.
 */
export function BackButton({ fallbackHref = "/", className }: BackButtonProps) {
  const router = useRouter();

  return (
    <Button
      variant="outline"
      size="lg"
      className={cn("flex-1 gap-1.5", className)}
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push(fallbackHref);
      }}
    >
      <ArrowLeft className="size-4" />
      Volver
    </Button>
  );
}
