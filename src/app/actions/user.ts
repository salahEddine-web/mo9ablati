"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { answerSchema, gameSchema, interviewSchema, profileSchema, refusalSchema } from "@/lib/validation";
import { signOut } from "@/server/auth";
import { db } from "@/server/db";
import { AppError } from "@/server/errors";
import { requireUser } from "@/server/guard";
import { deleteAccount } from "@/server/services/account";
import { saveGame } from "@/server/services/games";
import * as interviews from "@/server/services/interviews";
import { startPractice, submitPractice } from "@/server/services/practice";
import { analyseRefusal, getRefusal } from "@/server/services/refusal";
import { run, type State } from "./run";

const user = async () => requireUser(await getLocale());
const go = async (path: string) => redirect(`/${await getLocale()}${path}`);

export async function saveProfile(_: State, form: FormData): Promise<State> {
  return run(async () => {
    const { id } = await user();
    const data = profileSchema.parse(Object.fromEntries(form));
    await db.profile.upsert({ where: { userId: id }, create: { userId: id, ...data }, update: data });
    revalidatePath("/[locale]", "layout");
  });
}

export async function saveResumeText(_: State, form: FormData): Promise<State> {
  return run(async () => {
    const { id } = await user();
    const correctedText = String(form.get("text") ?? "").trim().slice(0, 20000);
    const done = await db.resume.updateMany({ where: { id: String(form.get("id")), userId: id }, data: { correctedText: correctedText || null } });
    if (!done.count) throw new AppError("notFound", 404);
    revalidatePath("/[locale]", "layout");
  });
}

export async function startInterview(_: State, form: FormData): Promise<State> {
  return run(async () => {
    const current = await user();
    const data = interviewSchema.parse(Object.fromEntries(form));
    const interview = await interviews.createInterview(current, data);
    await go(`/entretiens/${interview.id}`);
  });
}

export async function pauseInterview(id: string, paused: boolean) {
  const { id: userId } = await user();
  await interviews.setPaused(userId, id, paused);
  revalidatePath("/[locale]", "layout");
}

export async function saveDraft(id: string, draft: string) {
  const { id: userId } = await user();
  await interviews.saveDraft(userId, id, draft);
}

export async function finishInterview(id: string) {
  const { id: userId } = await user();
  const interview = await interviews.getInterview(userId, id);
  if (!interview.questions.some((q) => q.answers.length)) return;
  await interviews.completeInterview(userId, id);
  await go(`/rapports/${id}`);
}

export async function practise(_: State, form: FormData): Promise<State> {
  return run(async () => {
    const { id } = await user();
    await go(`/entrainement/${await startPractice(id, String(form.get("bankItemId")))}`);
  });
}

export async function recordGame(game: string, score: number): Promise<State> {
  return run(async () => {
    const { id } = await user();
    const data = gameSchema.parse({ game, score });
    await saveGame(id, data.game, data.score);
  });
}

export async function analyse(_: State, form: FormData): Promise<State> {
  return run(async () => {
    const { id } = await user();
    await go(`/refus/${await analyseRefusal(id, refusalSchema.parse(Object.fromEntries(form)))}`);
  });
}

export async function targetedTraining(_: State, form: FormData): Promise<State> {
  return run(async () => {
    const current = await user();
    const analysis = await getRefusal(current.id, String(form.get("id")));
    const profile = await db.profile.findUnique({ where: { userId: current.id } });
    const interview = await interviews.createInterview(
      current,
      {
        role: analysis.role ?? profile?.targetRole ?? "Poste visé",
        company: null,
        jobOffer: null,
        type: "MIXTE",
        difficulty: "INTERMEDIAIRE",
        style: "NEUTRE",
        plannedQuestions: 5,
        language: analysis.language,
        mode: "TEXT",
      },
      { kind: "TARGETED", refusalAnalysisId: analysis.id },
    );
    await go(`/entretiens/${interview.id}`);
  });
}

export async function removeAccount(_: State, form: FormData): Promise<State> {
  return run(async () => {
    const current = await user();
    if (String(form.get("email")).trim().toLowerCase() !== current.email) throw new AppError("invalid");
    await deleteAccount(current.id);
    await signOut({ redirectTo: `/${await getLocale()}` });
  });
}

export async function answerPractice(_: State, form: FormData): Promise<State> {
  return run(async () => {
    const { id } = await user();
    const content = answerSchema.parse(form.get("answer"));
    await submitPractice(id, String(form.get("interviewId")), content, form.get("viaVoice") === "true");
    revalidatePath("/[locale]", "layout");
  });
}
