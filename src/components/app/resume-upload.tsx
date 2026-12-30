"use client";

import { upload } from "@vercel/blob/client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Field, Input } from "@/components/ui/field";
import { useRouter } from "@/i18n/routing";

export function ResumeUpload({ userId, direct }: { userId: string; direct: boolean }) {
  const t = useTranslations();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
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
      <Field label={t("profile.upload")}>
        <Input type="file" accept="application/pdf" disabled={busy} onChange={(e) => e.target.files?.[0] && void send(e.target.files[0])} />
      </Field>
      {busy && <p role="status">{t("common.loading")}</p>}
      {error && <p role="alert" className="text-danger">{t(`error.${error}`)}</p>}
    </div>
  );
}
