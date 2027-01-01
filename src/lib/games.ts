/** Jeux de concentration : contenu et règles. Aucun appel à l'IA. */
export const GAMES = {
  eclair: { rounds: 5, timed: true },
  precis: { rounds: 10, timed: true },
  star: { rounds: 3, timed: false },
} as const;
export type GameId = keyof typeof GAMES;
export const GAME_IDS = Object.keys(GAMES) as GameId[];

/**
 * Une manche. Selon le jeu, « options » contient :
 * - eclair : la bonne reformulation, puis trois pièges ;
 * - precis : « precise » ou « vague » ;
 * - star : les quatre phrases dans le bon ordre.
 */
export type Item = { text: string; options: readonly string[]; note: string };
export type Round = Item & { shown: string[] };

export function shuffle<T>(list: readonly T[], random: () => number = Math.random): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

/** Tire les manches d'une partie, options mélangées. */
export function deal(pool: readonly Item[], game: GameId, random: () => number = Math.random): Round[] {
  return shuffle(pool, random).slice(0, GAMES[game].rounds).map((item) => {
    const shown = shuffle(item.options, random);
    // Une histoire déjà dans l'ordre n'aurait rien à remettre en place.
    const solved = game === "star" && shown.every((step, i) => step === item.options[i]);
    return { ...item, shown: solved ? shown.reverse() : shown };
  });
}

/** Secondes de lecture : un peu moins à chaque palier. */
export const readingTime = (text: string, index: number) => Math.max(4, Math.ceil(text.split(/\s+/).length * 0.4) - Math.floor(index / 2));

/** Points d'une histoire : un quart de moins par erreur. */
export const storyPoints = (errors: number) => Math.max(0, 1 - errors * 0.25);

export const gameScore = (points: readonly number[]) => Math.round((points.reduce((sum, p) => sum + p, 0) / Math.max(1, points.length)) * 100);

/** Plus longue suite de manches sans faute. */
export function bestStreak(points: readonly number[]) {
  let best = 0;
  let current = 0;
  for (const p of points) {
    current = p === 1 ? current + 1 : 0;
    best = Math.max(best, current);
  }
  return best;
}

// ─────────────────────────── Contenu (exemples fictifs) ───────────────────────────

type Locale = "fr" | "ar" | "en";
type Flash = readonly [question: string, right: string, ...traps: [string, string, string]];
type Sentence = readonly [text: string, why: string];
type Story = readonly [title: string, situation: string, task: string, action: string, result: string];

const FLASH: Record<Locale, readonly Flash[]> = {
  fr: [
    ["Parlez-moi d'une erreur récente, au travail ou pendant vos études, et de ce que vous avez changé ensuite.", "Une erreur récente, et ce que vous avez changé après", "Une erreur récente, et qui en était responsable", "Une réussite récente, et ce qu'elle vous a appris", "L'erreur d'un collègue, et votre réaction"],
    ["Décrivez un projet mené en équipe, en précisant votre rôle et non celui du groupe.", "Votre rôle personnel dans un projet d'équipe", "Le rôle de chaque membre de l'équipe", "Un projet que vous avez mené sans aide", "Le résultat final d'un projet d'équipe"],
    ["Pourquoi souhaitez-vous rejoindre notre entreprise plutôt qu'une autre du même secteur ?", "Ce qui distingue cette entreprise des autres, pour vous", "Les raisons qui vous ont fait choisir ce secteur", "Les raisons de quitter votre poste actuel", "Ce que vous savez de nos concurrents"],
    ["Comment avez-vous organisé votre travail quand deux échéances importantes tombaient le même jour ?", "Votre organisation face à deux urgences simultanées", "Une échéance que vous n'avez pas respectée", "Votre organisation pendant une journée normale", "Votre façon de répartir le travail dans une équipe"],
    ["Quelle compétence utile à ce poste vous manque encore, et comment comptez-vous l'acquérir ?", "Une compétence qui vous manque, et votre plan pour l'apprendre", "Votre meilleure compétence, et comment vous l'avez apprise", "Une compétence que vous aimeriez enseigner aux autres", "Une formation utile au poste, que vous avez déjà terminée"],
    ["Racontez-moi une situation où vous avez convaincu quelqu'un qui n'était pas d'accord avec vous au départ.", "Comment vous avez fait changer d'avis une personne", "Comment vous avez vous-même changé d'avis", "Un désaccord qui n'a jamais été résolu", "Comment vous avez rassuré une personne déjà d'accord"],
    ["Citez un outil que vous avez appris sans formation, et dites combien de temps il vous a fallu.", "Un outil appris par vous-même, et la durée de l'apprentissage", "Un outil appris en formation, et son utilité", "Un outil appris par vous-même, et les projets réalisés avec", "L'outil que vous utilisez le plus, et depuis quand"],
    ["Que feriez-vous durant votre premier mois si nous vous confiions ce poste ?", "Vos premières actions dans ce poste", "Vos objectifs de carrière sur plusieurs années", "Vos débuts dans votre dernier emploi", "La date à laquelle vous pouvez commencer"],
    ["Parlez-moi d'une critique que vous avez reçue et que vous avez trouvée juste.", "Une critique reçue que vous acceptez", "Une critique reçue que vous contestez", "Une critique que vous avez faite à quelqu'un", "Un compliment reçu qui vous a surpris"],
    ["Quelles sont vos prétentions salariales, et sur quoi vous appuyez-vous pour les fixer ?", "Le salaire souhaité, et comment vous l'avez estimé", "Votre dernier salaire, et pourquoi il a changé", "Le salaire souhaité, et les avantages attendus", "Votre avis sur la grille de salaires de l'entreprise"],
  ],
  ar: [
    ["حدّثني عن خطأ ارتكبته مؤخراً في العمل أو الدراسة، وعمّا غيّرته بعد ذلك.", "خطأ حديث، وما غيّرته بعده", "خطأ حديث، ومن كان المسؤول عنه", "نجاح حديث، وما تعلّمته منه", "خطأ ارتكبه زميل، وردّ فعلك"],
    ["صف مشروعاً أنجزته ضمن فريق، مع توضيح دورك أنت لا دور المجموعة.", "دورك الشخصي في مشروع جماعي", "دور كل عضو في الفريق", "مشروع أنجزته دون مساعدة", "النتيجة النهائية لمشروع جماعي"],
    ["لماذا ترغب في الانضمام إلى شركتنا بدلاً من شركة أخرى في القطاع نفسه؟", "ما يميّز هذه الشركة عن غيرها في نظرك", "الأسباب التي جعلتك تختار هذا القطاع", "أسباب ترك عملك الحالي", "ما تعرفه عن منافسينا"],
    ["كيف نظّمت عملك عندما حلّ موعدان نهائيان مهمّان في اليوم نفسه؟", "تنظيمك أمام أمرين عاجلين في وقت واحد", "موعد نهائي لم تلتزم به", "تنظيمك خلال يوم عادي", "طريقتك في توزيع العمل داخل فريق"],
    ["ما المهارة المفيدة لهذا المنصب التي ما زالت تنقصك، وكيف تنوي اكتسابها؟", "مهارة تنقصك، وخطتك لتعلّمها", "أفضل مهاراتك، وكيف تعلّمتها", "مهارة تودّ تعليمها للآخرين", "دورة مفيدة للمنصب أنهيتها من قبل"],
    ["احكِ لي عن موقف أقنعت فيه شخصاً لم يكن متفقاً معك في البداية.", "كيف جعلت شخصاً يغيّر رأيه", "كيف غيّرت أنت رأيك", "خلاف لم يُحلّ أبداً", "كيف طمأنت شخصاً كان متفقاً معك"],
    ["اذكر أداة تعلّمتها دون دورة تدريبية، وقل كم استغرق ذلك من الوقت.", "أداة تعلّمتها بنفسك، ومدّة التعلّم", "أداة تعلّمتها في دورة، وفائدتها", "أداة تعلّمتها بنفسك، والمشاريع التي أنجزتها بها", "الأداة التي تستعملها أكثر من غيرها، ومنذ متى"],
    ["ماذا ستفعل خلال شهرك الأول إذا أسندنا إليك هذا المنصب؟", "خطواتك الأولى في هذا المنصب", "أهدافك المهنية لعدة سنوات", "بداياتك في عملك الأخير", "التاريخ الذي يمكنك أن تبدأ فيه"],
    ["حدّثني عن نقد تلقّيته ووجدته صائباً.", "نقد تلقّيته وتقبله", "نقد تلقّيته وتعترض عليه", "نقد وجّهته إلى شخص آخر", "مديح تلقّيته وفاجأك"],
    ["ما الراتب الذي تطلبه، وعلى ماذا تعتمد في تحديده؟", "الراتب المطلوب، وكيف قدّرته", "راتبك الأخير، ولماذا تغيّر", "الراتب المطلوب، والامتيازات المنتظرة", "رأيك في سلّم رواتب الشركة"],
  ],
  en: [
    ["Tell me about a recent mistake, at work or in your studies, and what you changed afterwards.", "A recent mistake, and what you changed after it", "A recent mistake, and who was responsible", "A recent success, and what it taught you", "A colleague's mistake, and how you reacted"],
    ["Describe a team project, focusing on your own role and not on the group's.", "Your personal role in a team project", "The role of each team member", "A project you ran without any help", "The final result of a team project"],
    ["Why do you want to join our company rather than another one in the same sector?", "What sets this company apart for you", "The reasons you chose this sector", "The reasons for leaving your current job", "What you know about our competitors"],
    ["How did you organise your work when two important deadlines fell on the same day?", "How you organised two urgent tasks at once", "A deadline that you did not meet", "How you organise a normal day", "How you share out work in a team"],
    ["Which skill that matters for this job do you still lack, and how do you plan to gain it?", "A skill you lack, and your plan to learn it", "Your best skill, and how you learned it", "A skill you would like to teach others", "A relevant course that you have already finished"],
    ["Tell me about a time you convinced someone who disagreed with you at first.", "How you changed someone's mind", "How you changed your own mind", "A disagreement that was never settled", "How you reassured someone who already agreed"],
    ["Name a tool you learned without a course, and say how long it took you.", "A tool you taught yourself, and the time it took", "A tool you learned on a course, and its use", "A tool you taught yourself, and what you built with it", "The tool you use the most, and since when"],
    ["What would you do in your first month if we gave you this job?", "Your first actions in this job", "Your career goals over several years", "How you started in your last job", "The date when you can start"],
    ["Tell me about criticism you received and thought was fair.", "Criticism you received and accept", "Criticism you received and dispute", "Criticism you gave to someone else", "Praise you received that surprised you"],
    ["What salary do you expect, and what do you base it on?", "The salary you want, and how you worked it out", "Your last salary, and why it changed", "The salary you want, and the benefits you expect", "Your view of the company's pay scale"],
  ],
};

const PRECISE: Record<Locale, readonly Sentence[]> = {
  fr: [
    ["J'ai réduit le délai de traitement des commandes de trois jours à un jour.", "Un résultat mesuré, avec un avant et un après."],
    ["J'ai appelé douze clients en une semaine, et quatre ont renouvelé leur contrat.", "Une action, un nombre et un résultat."],
    ["Pendant mon stage, j'ai rédigé le guide d'accueil des nouveaux stagiaires.", "Une réalisation que l'on peut vérifier."],
    ["J'ai divisé le projet en six tâches et fait le point chaque lundi.", "Une méthode décrite clairement."],
    ["J'ai présenté le budget de l'association devant quarante membres.", "Un contexte et une action nette."],
    ["Quand le serveur est tombé en panne, j'ai restauré la sauvegarde de la veille.", "Un problème, puis votre action."],
    ["J'ai appris les bases d'Excel en trois semaines, avec un exercice par jour.", "Une durée et une méthode."],
    ["J'ai formé deux stagiaires à la caisse pendant un mois.", "Qui, quoi et combien de temps : tout y est."],
    ["J'ai trié deux cents réponses d'enquête pour en tirer les trois demandes principales.", "Une action, un volume et un but."],
    ["J'ai proposé un planning partagé, et les retards sont passés de cinq à un par mois.", "Votre idée, puis son effet mesuré."],
  ],
  ar: [
    ["قلّصتُ مدة معالجة الطلبات من ثلاثة أيام إلى يوم واحد.", "نتيجة مقيسة: قبل وبعد."],
    ["اتصلتُ باثني عشر زبوناً في أسبوع، فجدّد أربعة منهم عقودهم.", "فعل وعدد ونتيجة."],
    ["خلال تدريبي، كتبتُ دليل استقبال المتدربين الجدد.", "إنجاز يمكن التحقق منه."],
    ["قسّمتُ المشروع إلى ست مهام، وتابعتُ التقدم كل يوم اثنين.", "طريقة عمل موصوفة بوضوح."],
    ["قدّمتُ ميزانية الجمعية أمام أربعين عضواً.", "سياق وفعل واضح."],
    ["عندما تعطّل الخادم، استرجعتُ النسخة الاحتياطية لليوم السابق.", "مشكلة ثم ما فعلته أنت."],
    ["تعلّمتُ أساسيات إكسل في ثلاثة أسابيع، بتمرين واحد كل يوم.", "مدّة وطريقة."],
    ["درّبتُ متدربَين على العمل في الصندوق لمدة شهر.", "من وماذا وكم من الوقت: كل شيء موجود."],
    ["فرزتُ مئتي إجابة من استطلاع لاستخراج الطلبات الثلاثة الرئيسية.", "فعل وحجم وهدف."],
    ["اقترحتُ جدولاً مشتركاً، فانخفض التأخير من خمس مرات إلى مرة واحدة في الشهر.", "فكرتك ثم أثرها المقيس."],
  ],
  en: [
    ["I cut order processing time from three days to one.", "A measured result, with a before and an after."],
    ["I called twelve clients in one week, and four renewed their contract.", "An action, a number and a result."],
    ["During my internship, I wrote the welcome guide for new interns.", "An achievement that can be checked."],
    ["I split the project into six tasks and reviewed progress every Monday.", "A method, clearly described."],
    ["I presented the association's budget to forty members.", "A context and a clear action."],
    ["When the server went down, I restored the previous day's backup.", "A problem, then your action."],
    ["I learned the basics of Excel in three weeks, with one exercise a day.", "A length of time and a method."],
    ["I trained two interns on the till for a month.", "Who, what and how long: it is all there."],
    ["I sorted two hundred survey replies to find the three main requests.", "An action, a volume and a purpose."],
    ["I suggested a shared schedule, and delays fell from five to one a month.", "Your idea, then its measured effect."],
  ],
};

const VAGUE: Record<Locale, readonly Sentence[]> = {
  fr: [
    ["Ma motivation est vraiment très forte.", "Une qualité sans preuve : ajoutez un fait."],
    ["J'ai un bon esprit d'équipe.", "Dites avec qui, et ce que vous avez fait."],
    ["J'ai participé à plusieurs projets importants, avec beaucoup de responsabilités.", "Lesquels ? Quel était votre rôle ?"],
    ["Nous avons obtenu de très bons résultats grâce au sérieux de toute l'équipe.", "« Nous » cache votre rôle, et aucun résultat n'est donné."],
    ["Je m'adapte facilement à toutes les situations.", "Choisissez une situation et racontez-la."],
    ["J'ai appris énormément de choses utiles pendant mon stage, sur tous les plans.", "Nommez une seule chose apprise."],
    ["Je travaille bien sous pression.", "Racontez une échéance réelle."],
    ["J'ai aidé à améliorer l'organisation du service de façon très efficace.", "Dites ce qui a changé grâce à vous."],
    ["Mon défaut, c'est le perfectionnisme.", "Une réponse toute faite : donnez un vrai exemple."],
    ["Je connais bien les outils informatiques.", "Citez les outils, et ce que vous en faites."],
  ],
  ar: [
    ["حماسي كبير جداً حقاً.", "صفة بلا دليل: أضف واقعة."],
    ["لديّ روح الفريق.", "قل مع من عملت، وماذا فعلت."],
    ["شاركتُ في عدة مشاريع مهمة، مع مسؤوليات كثيرة.", "أي مشاريع؟ وما كان دورك؟"],
    ["حققنا نتائج جيدة جداً بفضل جدّية الفريق كله.", "كلمة «حققنا» تخفي دورك، ولا توجد أي نتيجة محددة."],
    ["أتأقلم بسهولة مع كل المواقف.", "اختر موقفاً واحداً واحكِه."],
    ["تعلّمتُ أشياء مفيدة كثيرة جداً خلال تدريبي، على جميع المستويات.", "اذكر شيئاً واحداً تعلّمته."],
    ["أعمل جيداً تحت الضغط.", "احكِ عن موعد نهائي حقيقي."],
    ["ساعدتُ في تحسين تنظيم القسم بطريقة فعّالة جداً.", "قل ما الذي تغيّر بفضلك."],
    ["عيبي هو السعي إلى الكمال.", "إجابة جاهزة: أعطِ مثالاً حقيقياً."],
    ["أعرف الأدوات المعلوماتية جيداً.", "اذكر الأدوات، وما تفعله بها."],
  ],
  en: [
    ["My motivation is really very strong.", "A quality without proof: add a fact."],
    ["I am a good team player.", "Say who you worked with, and what you did."],
    ["I took part in several important projects, with a lot of responsibility.", "Which ones? What was your role?"],
    ["We achieved very good results thanks to the whole team's hard work.", "“We” hides your role, and no result is given."],
    ["I adapt easily to any situation.", "Pick one situation and tell it."],
    ["I learned a huge amount of useful things during my internship, at every level.", "Name one single thing you learned."],
    ["I work well under pressure.", "Describe a real deadline."],
    ["I helped to improve how the department was organised in a very efficient way.", "Say what changed thanks to you."],
    ["My weakness is perfectionism.", "A ready-made answer: give a real example."],
    ["I know computer tools well.", "Name the tools, and what you do with them."],
  ],
};

const STORIES: Record<Locale, readonly Story[]> = {
  fr: [
    ["Un client mécontent", "Au guichet, un client attendait son dossier depuis deux semaines.", "Je devais lui donner une réponse le jour même.", "J'ai appelé le service concerné et retrouvé la pièce manquante.", "Son dossier a été validé le lendemain."],
    ["Un site en retard", "À deux semaines de la remise, notre site étudiant n'avait aucune page terminée.", "Ma mission était de remettre le projet dans les temps.", "J'ai réduit la liste des pages et fixé un point chaque soir.", "Le site a été rendu à temps, avec cinq pages complètes."],
    ["Une réserve en désordre", "Dans la réserve du magasin, chaque article demandait plusieurs minutes de recherche.", "Mon responsable m'a demandé de simplifier le rangement.", "J'ai classé les articles par rayon et étiqueté chaque étagère.", "Trouver un article prend maintenant moins d'une minute."],
    ["Un désaccord dans le groupe", "Dans notre groupe, deux personnes défendaient des sujets différents.", "Je devais nous aider à choisir avant vendredi.", "J'ai fait lister les avantages de chaque sujet, puis organisé un vote.", "Le sujet a été choisi en une séance."],
    ["Un projecteur en panne", "Le matin d'une présentation, le vidéoprojecteur est tombé en panne.", "Je devais quand même présenter nos résultats à trente personnes.", "J'ai imprimé les deux graphiques principaux et adapté mon discours.", "La présentation a tenu dans le temps prévu, et le projet a été accepté."],
    ["Une facture payée deux fois", "En vérifiant les comptes du mois, j'ai vu qu'une facture avait été payée deux fois.", "Je devais corriger l'erreur avant la clôture.", "J'ai envoyé les deux preuves de paiement au fournisseur.", "Le montant a été remboursé en cinq jours."],
  ],
  ar: [
    ["زبون غير راضٍ", "عند الشباك، كان زبون ينتظر ملفه منذ أسبوعين.", "كان عليّ أن أعطيه جواباً في اليوم نفسه.", "اتصلتُ بالمصلحة المعنية ووجدتُ الوثيقة الناقصة.", "تمت الموافقة على ملفه في اليوم التالي."],
    ["موقع متأخر", "قبل أسبوعين من موعد التسليم، لم تكن أي صفحة من موقعنا الطلابي جاهزة.", "كانت مهمتي أن يُسلَّم المشروع في موعده.", "قلّصتُ قائمة الصفحات وحدّدتُ اجتماعاً قصيراً كل مساء.", "سُلِّم الموقع في الموعد بخمس صفحات كاملة."],
    ["مخزن غير مرتّب", "في مخزن المتجر، كان البحث عن كل سلعة يستغرق عدة دقائق.", "طلب مني المسؤول تبسيط الترتيب.", "صنّفتُ السلع حسب القسم ووضعتُ ملصقاً على كل رف.", "أصبح العثور على سلعة يستغرق أقل من دقيقة."],
    ["خلاف داخل المجموعة", "في مجموعتنا، كان شخصان يدافعان عن موضوعين مختلفين.", "كان عليّ أن أساعدنا على الاختيار قبل يوم الجمعة.", "طلبتُ كتابة مزايا كل موضوع، ثم نظّمتُ تصويتاً.", "اختير الموضوع في جلسة واحدة."],
    ["جهاز عرض معطّل", "في صباح يوم العرض، تعطّل جهاز العرض.", "كان عليّ رغم ذلك أن أقدّم نتائجنا أمام ثلاثين شخصاً.", "طبعتُ الرسمين البيانيين الرئيسيين وعدّلتُ كلامي.", "انتهى العرض في الوقت المحدد، وقُبل المشروع."],
    ["فاتورة دُفعت مرتين", "أثناء مراجعة حسابات الشهر، لاحظتُ أن فاتورة دُفعت مرتين.", "كان عليّ تصحيح الخطأ قبل إغلاق الحسابات.", "أرسلتُ إثباتَي الدفع إلى المورّد.", "استُرجع المبلغ خلال خمسة أيام."],
  ],
  en: [
    ["An unhappy customer", "At the counter, a customer had been waiting two weeks for a file.", "I had to give them an answer that same day.", "I called the department in charge and found the missing document.", "The file was approved the next day."],
    ["A late website", "Two weeks before the deadline, our student website had no finished page.", "My job was to get the project delivered on time.", "I cut the list of pages and set a short check-in every evening.", "The site was delivered on time, with five complete pages."],
    ["A messy stockroom", "In the shop's stockroom, every item took several minutes to find.", "My manager asked me to make the storage simpler.", "I sorted the items by department and labelled every shelf.", "Finding an item now takes less than a minute."],
    ["A disagreement in the group", "In our group, two people were pushing for different topics.", "I had to help us choose before Friday.", "I asked everyone to list the strengths of each topic, then ran a vote.", "The topic was chosen in a single meeting."],
    ["A broken projector", "On the morning of a presentation, the projector broke down.", "I still had to present our results to thirty people.", "I printed the two main charts and adapted my talk.", "The presentation ran to time, and the project was approved."],
    ["An invoice paid twice", "While checking the month's accounts, I saw that an invoice had been paid twice.", "I had to fix the mistake before the books closed.", "I sent both proofs of payment to the supplier.", "The amount was refunded within five days."],
  ],
};

/** Manches possibles d'un jeu, dans une langue d'interface. */
export function gamePool(game: GameId, locale: string): Item[] {
  const l: Locale = locale === "ar" || locale === "en" ? locale : "fr";
  if (game === "eclair") return FLASH[l].map(([text, ...options]) => ({ text, options, note: options[0] }));
  if (game === "star") return STORIES[l].map(([text, ...options]) => ({ text, options, note: options.join(" ") }));
  const sentences = (list: readonly Sentence[], kind: string) => list.map(([text, note]) => ({ text, options: [kind], note }));
  return [...sentences(PRECISE[l], "precise"), ...sentences(VAGUE[l], "vague")];
}
