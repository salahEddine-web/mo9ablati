import { FileText, GraduationCap } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { saveProfile, saveResumeText } from "@/app/actions/user";
import { ActionForm } from "@/components/app/action-form";
import { ResumeUpload } from "@/components/app/resume-upload";
import { Card, CardHeader, PageHeader } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { EDUCATION, EXPERIENCE, LANGUAGES } from "@/lib/options";
import { db } from "@/server/db";
import { requireUser } from "@/server/guard";

export default async function ProfilePage() {
  const user = await requireUser();
  const t = await getTranslations();
  const [profile, resume] = await Promise.all([
    db.profile.findUnique({ where: { userId: user.id } }),
    db.resume.findFirst({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
  ]);
  const options = (values: readonly string[]) => values.map((v) => <option key={v} value={v}>{t(`opt.${v}`)}</option>);
  return (
    <div className="space-y-4">
      <PageHeader title={t("nav.profile")} />
      <div className="grid items-start gap-4 xl:grid-cols-2">
      <Card className="space-y-4">
        <CardHeader title={t("profile.goal")} icon={GraduationCap} />
        <ActionForm action={saveProfile} submit={t("common.save")}>
          <Field label={t("profile.field")}><Input name="field" required maxLength={120} defaultValue={profile?.field} /></Field>
          <Field label={t("profile.target")}><Input name="targetRole" required maxLength={120} defaultValue={profile?.targetRole} /></Field>
          <Field label={t("profile.education")}><Select name="educationLevel" defaultValue={profile?.educationLevel ?? "BAC_3"}>{options(EDUCATION)}</Select></Field>
          <Field label={t("profile.experience")}><Select name="experienceLevel" defaultValue={profile?.experienceLevel ?? "NONE"}>{options(EXPERIENCE)}</Select></Field>
          <Field label={t("profile.language")}><Select name="preferredLanguage" defaultValue={profile?.preferredLanguage ?? "FR"}>{options(LANGUAGES)}</Select></Field>
        </ActionForm>
      </Card>
      <Card className="space-y-4">
        <CardHeader title={t("profile.cv")} icon={FileText} />
        <ResumeUpload userId={user.id} direct={Boolean(process.env.BLOB_READ_WRITE_TOKEN)} />
        {resume && (
          <ActionForm key={resume.id} action={saveResumeText} submit={t("common.save")}>
            <input type="hidden" name="id" value={resume.id} />
            <Field label={`${t("profile.extracted")} — ${resume.fileName}`}>
              <Textarea name="text" rows={14} maxLength={20000} defaultValue={resume.correctedText ?? resume.extractedText} />
            </Field>
          </ActionForm>
        )}
      </Card>
      </div>
    </div>
  );
}
