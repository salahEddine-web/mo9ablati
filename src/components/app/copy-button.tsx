"use client";

import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyButton({ text }: { text: string }) {
  const t = useTranslations("common");
  const [done, setDone] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(text);
    setDone(true);
    setTimeout(() => setDone(false), 2000);
  }
  return <Button variant="outline" onClick={() => void copy()}>{done ? <Check className="pop size-4 text-success" aria-hidden /> : <Copy className="size-4" aria-hidden />}{t(done ? "copied" : "copy")}</Button>;
}
