import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Feedback } from "@/components/app/feedback";
import { PracticeAnswer } from "@/components/app/practice-answer";
import { Star } from "@/components/app/star";
import { Card, MiniScore, Scene, Subtitle, Title } from "@/components/ui/card";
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
    <Card key={a.id} className="rise space-y-4">
      <div className="flex items-center gap-3"><MiniScore score={a.score} /><Subtitle>{t("practice.attempt", { n: a.attempt })}</Subtitle></div>
      <p className="whitespace-pre-wrap text-muted-foreground" dir="auto">{a.content}</p>
      <Feedback value={a.evaluation} />
    </Card>
  );
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <Scene className="flex items-center gap-5 p-5 sm:p-8">
        <Star className="size-16 shrink-0 sm:size-24" />
        <Title className="min-w-0 flex-1 text-xl leading-snug sm:text-3xl" dir="auto">{question.text}</Title>
      </Scene>
      <Card className="space-y-3">
        <Subtitle>{t("practice.new")}</Subtitle>
        <PracticeAnswer key={attempts.length} interviewId={id} language={interview.language} attempt={attempts.length + 1} initial={attempts[0]?.content ?? ""} />
      </Card>
      {attempts.length > 1 && (
        <>
          <Subtitle className="pt-2 font-display text-lg">{t("practice.compare")}</Subtitle>
          <div className="grid items-start gap-4 md:grid-cols-2">{[attempts[1]!, attempts[0]!].map(block)}</div>
        </>
      )}
      {attempts.length === 1 && block(attempts[0]!)}
      {attempts.slice(2).map(block)}
    </div>
  );
}
