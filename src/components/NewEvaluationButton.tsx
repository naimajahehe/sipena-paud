"use client";

import { Plus } from "lucide-react";
import { usePortal } from "./PortalProvider";

export function NewEvaluationButton({
  label = "Evaluasi baru",
  className = "btn btn-primary",
}: {
  label?: string;
  className?: string;
}) {
  const { startEvaluation } = usePortal();
  return (
    <button type="button" onClick={startEvaluation} className={className}>
      <Plus aria-hidden="true" className="h-5 w-5" />
      {label}
    </button>
  );
}
