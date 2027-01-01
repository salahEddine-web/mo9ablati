"use client";

import { upload } from "@vercel/blob/client";
import { FileUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useRouter } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { Star } from "./star";

export function ResumeUpload({ userId, direct }: { userId: string; direct: boolean }) {
  const t = useTranslations();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(file: File) {
    setError(null);
    if (file.size > 5 * 1024 * 1024) return setError("tooLarge");
    setBusy(true);
    try {
      let init: RequestInit;
      if (direct) {
        const blob = await upload(`resumes/${userId}/${crypto.randomUUID()}.pdf`, file, { access: "private", handleUploadUrl: "/api/resumes/token", contentType: "application/pdf" });
        init = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pathname: blob.pathname, fileName: file.name }) };
      } else {
        const form = new FormData();
        form.set("file", file);
        init = { method: "POST", body: form };
      }
      const response = await fetch("/api/resumes", init);
      if (!response.ok) {
        const code = ((await response.json()) as { error?: string }).error;
        setError(code && t.has(`error.${code}`) ? code : "generic");
      } else router.refresh();
    } catch {
      setError("generic");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      {/* Le champ couvre toute la zone : clic, clavier et dépôt de fichier restent natifs. */}
      <label onDragOver={() => setOver(true)} onDragLeave={() => setOver(false)} onDrop={() => setOver(false)} className={cn("relative flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-7 text-center transition duration-300 focus-within:border-primary hover:border-primary/60 hover:bg-soft/50", over ? "scale-[1.01] border-primary bg-soft" : "border-border")}>
        {busy ? <Star state="thinking" className="size-9" /> : <FileUp className={cn("size-9 text-primary transition-transform duration-300", over && "-translate-y-1")} strokeWidth={1.5} aria-hidden />}
        <span className="text-base font-medium" role={busy ? "status" : undefined}>{t(busy ? "common.loading" : "profile.drop")}</span>
        <span className="text-xs text-muted-foreground">{t("profile.upload")}</span>
        <input type="file" accept="application/pdf" disabled={busy} className="absolute inset-0 cursor-pointer opacity-0" onChange={(e) => e.target.files?.[0] && void send(e.target.files[0])} />
      </label>
      {error && <p role="alert" className="text-danger">{t(`error.${error}`)}</p>}
    </div>
  );
}
