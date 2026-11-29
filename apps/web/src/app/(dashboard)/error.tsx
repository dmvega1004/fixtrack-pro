"use client";

import { SectionError } from "@/components/shared/section-error";

interface DashboardErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function DashboardError({ error, reset }: DashboardErrorProps) {
  return <SectionError error={error} reset={reset} />;
}
