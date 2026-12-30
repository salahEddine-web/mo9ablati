import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "@node-rs/argon2";
import { PrismaClient } from "../src/generated/prisma/client";
import type { Difficulty, ExerciseKind, InterviewLanguage, InterviewType } from "../src/generated/prisma/enums";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

type Row = [string, InterviewType, Difficulty, ExerciseKind, [string, string, string, string]];
const LANGS: InterviewLanguage[] = ["FR", "AR", "DARIJA", "EN"];

// Chaque ligne : [français, arabe, darija, anglais]
const BANK: Row[] = [
  ["Général", "RH", "DEBUTANT", "PRESENTATION", ["Parlez-moi de vous.", "حدّثني عن نفسك.", "عاود ليا على راسك.", "Tell me about yourself."]],
  ["Général", "RH", "INTERMEDIAIRE", "DEFAUTS", ["Quel est votre principal défaut et que faites-vous pour le corriger ?", "ما أبرز نقطة ضعف لديك وكيف تعمل على تحسينها؟", "شنو هو العيب اللي عندك وشنو كتدير باش تصلحو؟", "What is your main weakness and what are you doing about it?"]],
  ["Général", "RH", "INTERMEDIAIRE", "SALAIRE", ["Quelles sont vos prétentions salariales ?", "ما هو الراتب الذي تنتظره؟", "شحال بغيتي فالصالير؟", "What are your salary expectations?"]],
  ["Général", "COMPORTEMENTAL", "INTERMEDIAIRE", "STAR", ["Racontez un conflit dans une équipe et votre rôle pour le résoudre.", "احكِ عن خلاف داخل فريق ودورك في حلّه.", "عاود ليا على شي مشكل فالفريق وشنو درتي باش تحلّو.", "Describe a team conflict and your part in resolving it."]],
  ["Général", "COMPORTEMENTAL", "AVANCE", "STAR", ["Racontez un échec et ce que vous en avez tiré.", "احكِ عن تجربة فشل وما تعلّمته منها.", "عاود ليا على شي حاجة ما نجحتيش فيها وشنو تعلمتي.", "Tell me about a failure and what you learned."]],
  ["Général", "RH", "DEBUTANT", "QUESTION", ["Pourquoi voulez-vous ce poste ?", "لماذا تريد هذا المنصب؟", "علاش بغيتي هاد الخدمة؟", "Why do you want this job?"]],
  ["Informatique", "TECHNIQUE", "DEBUTANT", "QUESTION", ["Expliquez la différence entre une requête GET et POST.", "اشرح الفرق بين طلب GET وطلب POST.", "شرح ليا الفرق بين GET و POST.", "Explain the difference between GET and POST."]],
  ["Informatique", "TECHNIQUE", "AVANCE", "QUESTION", ["Comment diagnostiquez-vous une application devenue lente ?", "كيف تشخّص تطبيقاً أصبح بطيئاً؟", "كيفاش كتعرف علاش شي تطبيق ولا تقيل؟", "How would you diagnose a slow application?"]],
  ["Commerce", "TECHNIQUE", "INTERMEDIAIRE", "QUESTION", ["Comment réagissez-vous à un client qui trouve le prix trop élevé ?", "كيف تتعامل مع زبون يرى أن السعر مرتفع؟", "كيفاش تتعامل مع كليان كيقول الثمن غالي؟", "How do you handle a customer who says the price is too high?"]],
  ["Gestion", "MIXTE", "INTERMEDIAIRE", "QUESTION", ["Comment fixez-vous vos priorités quand les délais se chevauchent ?", "كيف تحدد أولوياتك عند تداخل المواعيد؟", "كيفاش كترتب الأولويات ملي كيتخلطو المواعيد؟", "How do you prioritise overlapping deadlines?"]],
  ["Admission", "RH", "DEBUTANT", "QUESTION", ["Pourquoi avez-vous choisi notre école ?", "لماذا اخترت مدرستنا؟", "علاش ختاريتي المدرسة ديالنا؟", "Why did you choose our school?"]],
];

async function main() {
  if ((await db.questionBank.count()) === 0) {
    await db.questionBank.createMany({
      data: BANK.flatMap(([field, type, difficulty, kind, texts]) => LANGS.map((language, i) => ({ field, type, difficulty, kind, language, text: texts[i]! }))),
    });
    console.log("Banque de questions créée.");
  }

  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    if (ADMIN_PASSWORD.length < 10) throw new Error("ADMIN_PASSWORD : 10 caractères minimum");
    const email = ADMIN_EMAIL.trim().toLowerCase();
    await db.user.upsert({
      where: { email },
      create: { email, name: "Admin", role: "ADMIN", passwordHash: await hash(ADMIN_PASSWORD) },
      update: { role: "ADMIN" },
    });
    console.log(`Administrateur : ${email}`);
  }

  // Compte de démonstration avec un rapport d'exemple, uniquement sur demande.
  if (process.env.SEED_DEMO === "1") {
    const email = "demo@mo9ablati.test";
    if (!(await db.user.findUnique({ where: { email } }))) {
      await db.user.create({
        data: {
          email,
          name: "Compte démo",
          passwordHash: await hash("demo-mo9ablati"),
          profile: { create: { field: "Informatique", educationLevel: "BAC_3", experienceLevel: "LESS_THAN_1", targetRole: "Développeur web junior" } },
          interviews: {
            create: {
              role: "Développeur web junior",
              type: "MIXTE",
              difficulty: "DEBUTANT",
              style: "BIENVEILLANT",
              language: "FR",
              plannedQuestions: 5,
              status: "COMPLETED",
              completedAt: new Date(),
              questions: {
                create: {
                  position: 1,
                  text: "Parlez-moi de vous.",
                  answers: {
                    create: {
                      content: "Je suis étudiant en informatique et j'aime le web.",
                      score: 55,
                      evaluation: {
                        strengths: ["Réponse claire et directe."],
                        weaknesses: ["Aucun projet cité."],
                        quote: "j'aime le web",
                        improved: "Je suis étudiant en informatique, passionné par le web. J'ai réalisé [à compléter].",
                      },
                    },
                  },
                },
              },
              report: {
                create: {
                  status: "READY",
                  globalScore: 56,
                  decision: "A_REVOIR",
                  relevance: 65, clarity: 70, structure: 50, examples: 30, motivation: 60,
                  decisionReasons: ["Peu d'exemples concrets."],
                  weaknessTags: ["exemples", "structure"],
                  priorities: [
                    { title: "Citer des projets", why: "Ils prouvent vos compétences.", exercise: "STAR" },
                    { title: "Structurer", why: "Suivre : présent, passé, projet.", exercise: "PRESENTATION" },
                    { title: "Préciser la motivation", why: "Lier au poste.", exercise: "QUESTION" },
                  ],
                  actionPlan: Array.from({ length: 7 }, (_, i) => ({ day: i + 1, title: `Jour ${i + 1}`, task: "Refaire une réponse avec la méthode STAR." })),
                },
              },
            },
          },
        },
      });
    }
    console.log(`Démo : ${email} / demo-mo9ablati`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
