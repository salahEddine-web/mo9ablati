import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Feedback } from "@/components/app/feedback";
import { PracticeAnswer } from "@/components/app/practice-answer";
import { Card, Subtitle, Title } from "@/components/ui/card";
import { requireUser } from "@/server/guard";
import { orNotFound } from "@/server/page";
import { getInterview } from "@/server/services/interviews";

export default async function PracticePage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id, locale } = await params;
  const user = await requireUser(locale);
  const interview = await orNotFound(getInterview(user.id, id));
  const question = interview.questions[0];
  if (interview.kind !== "PRACTICE" || !question) notFound();
  const t = await getTranslations();
  const attempts = [...question.answers].reverse();
  const block = (a: (typeof attempts)[number]) => (
    <Card key={a.id} className="space-y-3">
      <Subtitle>{t("practice.attempt", { n: a.attempt })}</Subtitle>
      <p className="whitespace-pre-wrap text-sm" dir="auto">{a.content}</p>
      <Feedback value={a.evaluation} score={a.score} />
    </Card>
  );
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Title className="text-xl" dir="auto">{question.text}</Title>
      <Card>
        <Subtitle>{t("practice.new")}</Subtitle>
        <PracticeAnswer key={attempts.length} interviewId={id} language={interview.language} initial={attempts[0]?.content ?? ""} />
      </Card>
      {attempts.length > 1 && (
        <>
          <Subtitle>{t("practice.compare")}</Subtitle>
          <div className="grid gap-4 md:grid-cols-2">{[attempts[1]!, attempts[0]!].map(block)}</div>
        </>
      )}
      {attempts.length === 1 && block(attempts[0]!)}
      {attempts.slice(2).map(block)}
    </div>
  );
}
