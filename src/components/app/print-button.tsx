"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintButton({ label }: { label: string }) {
  return <Button variant="outline" className="no-print" onClick={() => window.print()}><Download className="size-4" aria-hidden />{label}</Button>;
}
