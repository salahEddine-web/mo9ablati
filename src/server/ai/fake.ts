// Réponses simulées (AI_FAKE=1) : démo sans clé et tests de bout en bout.
import type { Evaluation, Feedback, RefusalResult } from "./schemas";

const QUESTIONS = [
  "Pouvez-vous vous présenter en quelques phrases ?",
  "Pourquoi ce poste vous intéresse-t-il ?",
  "Racontez une difficulté rencontrée dans un projet et comment vous l'avez résolue.",
  "Quelle compétence vous sera la plus utile à ce poste ? Donnez un exemple.",
  "Comment travaillez-vous en équipe ?",
  "Quel est le résultat dont vous êtes le plus fier ?",
  "Comment organisez-vous votre travail quand tout est urgent ?",
];

export const fakeQuestion = (index: number) => `[QUESTION] ${QUESTIONS[index % QUESTIONS.length]}`;

export function fakeFeedback(answer: string): Feedback {
  return {
    strengths: ["Vous répondez directement à la question."],
    weaknesses: ["Ajoutez un exemple concret et son résultat."],
    quote: answer.slice(0, 80),
    improved: `${answer}\nPar exemple : [à compléter]. Résultat : [à compléter].`,
    score: Math.min(85, 40 + Math.floor(answer.length / 5)),
  };
}

export function fakeEvaluation(items: { id: string; answer: string }[]): Evaluation {
  const base = Math.round(items.reduce((sum, i) => sum + fakeFeedback(i.answer).score, 0) / Math.max(1, items.length));
  return {
    criteria: { relevance: base, clarity: base, structure: base, examples: Math.max(0, base - 15), motivation: base, technical: null },
    decisionReasons: ["Évaluation simulée : les réponses manquent d'exemples chiffrés."],
    weaknessTags: ["exemples", "structure"],
    priorities: [
      { title: "Donner des exemples concrets", why: "Ils rendent vos réponses crédibles.", exercise: "STAR" },
      { title: "Structurer les réponses", why: "Le recruteur suit mieux.", exercise: "STAR" },
      { title: "Soigner la présentation", why: "Elle donne le ton.", exercise: "PRESENTATION" },
    ],
    actionPlan: Array.from({ length: 7 }, (_, i) => ({ day: i + 1, title: `Jour ${i + 1}`, task: "Refaites une réponse avec la méthode STAR." })),
    questions: items.map((i) => ({ id: i.id, ...fakeFeedback(i.answer) })),
  };
}

export const fakeRefusal: RefusalResult = {
  hypotheses: [{ cause: "Réponses trop générales (hypothèse)", why: "Peu d'exemples sont mentionnés.", confidence: "faible", tag: "exemples" }],
  emailSubject: "Demande de retour sur mon entretien",
  emailBody: "Bonjour,\n\nMerci pour le temps accordé. Pourriez-vous me donner un retour sur mon entretien ?\n\nCordialement,\n[à compléter]",
};
