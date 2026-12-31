import { redirect } from "next/navigation";
import { InterviewRoom } from "@/components/app/interview-room";
import { Title } from "@/components/ui/card";
import { elapsedSeconds } from "@/lib/logic";
import { requireUser } from "@/server/guard";
import { orNotFound } from "@/server/page";
import { getInterview } from "@/server/services/interviews";

export default async function InterviewPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { id, locale } = await params;
  const user = await requireUser(locale);
  const interview = await orNotFound(getInterview(user.id, id));
  if (interview.kind === "PRACTICE") redirect(`/${locale}/entrainement/${id}`);
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Title dir="auto">{interview.role}</Title>
      <InterviewRoom
        id={interview.id}
        language={interview.language}
        voiceMode={interview.mode === "VOICE"}
        paused={interview.status === "PAUSED"}
        completed={interview.status === "COMPLETED"}
        planned={interview.plannedQuestions}
        elapsed={elapsedSeconds(interview)}
        draft={interview.draftAnswer ?? ""}
        // Aucune note ni évaluation n'est envoyée au navigateur pendant l'entretien.
        questions={interview.questions.map((q) => ({ id: q.id, text: q.text, isFollowUp: q.isFollowUp, answer: q.answers[0]?.content ?? null }))}
      />
    </div>
  );
}
