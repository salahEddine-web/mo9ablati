import { expect, test, type Page } from "@playwright/test";
import { gamePool } from "../../src/lib/games";

const unique = () => `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;

async function register(page: Page) {
  await page.goto("/fr/inscription");
  await page.getByLabel("Nom").fill("Test");
  await page.getByLabel("E-mail").fill(unique());
  await page.getByLabel("Mot de passe").fill("motdepasse-test-123");
  await page.getByRole("button", { name: "Créer un compte" }).click();
  await page.waitForURL("**/fr/tableau-de-bord");
}

async function noHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
}

test("inscription, entretien de 5 questions avec rechargement, rapport, accès refusé à un autre", async ({ page, browser }) => {
  await register(page);
  await page.goto("/fr/entretiens/nouveau");
  await page.getByLabel("Poste", { exact: true }).fill("Développeur");
  await page.getByRole("button", { name: "Lancer l'entretien" }).click();
  await page.waitForURL(/\/entretiens\/c/);
  const interviewUrl = page.url();

  for (let i = 1; i <= 5; i++) {
    await expect(page.getByText(`Question ${i} sur 5`)).toBeVisible();
    const box = page.getByRole("textbox", { name: "Votre réponse" });
    await expect(box).toBeVisible();
    if (i === 3) {
      await box.fill("Brouillon conservé après rechargement");
      await page.reload();
      await expect(box).toHaveValue("Brouillon conservé après rechargement");
      await expect(page.getByText("Historique (2)")).toBeVisible();
    }
    await box.fill(`Ma réponse numéro ${i} avec un exemple concret tiré d'un projet.`);
    await noHorizontalScroll(page);
    await page.getByRole("button", { name: "Valider ma réponse" }).click();
    if (i < 5) await expect(page.getByText(`Question ${i + 1} sur 5`)).toBeVisible();
  }

  await expect(page.getByText("L'entretien est terminé. Merci.")).toBeVisible();
  await page.getByRole("button", { name: "Voir le rapport" }).click();
  await expect(page.getByText("Score global")).toBeVisible();
  await expect(page.getByText("pas une prédiction d'embauche")).toBeVisible();
  await noHorizontalScroll(page);
  const reportUrl = page.url();

  const other = await browser.newContext();
  const stranger = await other.newPage();
  await register(stranger);
  for (const url of [reportUrl, interviewUrl]) {
    await stranger.goto(url);
    await expect(stranger.getByText("Page introuvable.")).toBeVisible();
    await expect(stranger.getByText("Ma réponse numéro")).toHaveCount(0);
  }
  const id = reportUrl.split("/").pop();
  const api = await stranger.request.post(`/api/interviews/${id}/report`);
  expect(api.status()).toBe(404);
  const speech = await stranger.request.post(`/api/interviews/${interviewUrl.split("/").pop()}/speech`, { data: { questionId: "x" } });
  expect(speech.status()).toBe(404);
  await stranger.goto("/fr/admin");
  await expect(stranger).toHaveURL(/tableau-de-bord/);
  await other.close();
});

test("arabe : page en RTL sans défilement horizontal à 360 px", async ({ page }) => {
  await page.goto("/ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await noHorizontalScroll(page);
  await register(page);
  for (const path of ["tableau-de-bord", "profil", "entretiens/nouveau", "entrainement", "refus", "compte"]) {
    await page.goto(`/ar/${path}`);
    await expect(page.locator("h1")).toBeVisible();
    await noHorizontalScroll(page);
  }
});

test("analyse d'un refus puis entraînement ciblé", async ({ page }) => {
  await register(page);
  await page.goto("/fr/refus");
  await page.getByLabel("E-mail de refus").fill("Nous ne donnerons pas suite à votre candidature.");
  await page.getByRole("button", { name: "Analyser" }).click();
  await expect(page.getByRole("heading", { name: "Causes possibles (hypothèses)" })).toBeVisible();
  await page.getByRole("button", { name: "Lancer un entraînement ciblé" }).click();
  await expect(page.getByRole("textbox", { name: "Votre réponse" })).toBeVisible();
});

// PDF minimal valide contenant une ligne de texte.
function tinyPdf(text: string) {
  const stream = `BT /F1 12 Tf 20 100 Td (${text}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let body = "%PDF-1.4\n";
  const offsets = objects.map((o, i) => {
    const at = body.length;
    body += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return at;
  });
  const xref = body.length;
  body += `xref\n0 6\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  body += `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return Buffer.from(body, "latin1");
}

test("import du CV, exercice refait et comparé, export puis suppression du compte", async ({ page }) => {
  await register(page);
  await page.goto("/fr/profil");
  await page.locator('input[type="file"]').setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: tinyPdf("Licence informatique Rabat") });
  await expect(page.getByRole("textbox", { name: /Texte extrait/ })).toHaveValue(/Licence informatique Rabat/);

  await page.goto("/fr/entrainement");
  await page.getByRole("button", { name: "S'exercer" }).first().click();
  await page.waitForURL(/\/entrainement\/c/);
  const box = page.getByRole("textbox", { name: "Votre réponse" });
  await box.fill("Première réponse courte.");
  await page.getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByRole("heading", { name: "Version 1" })).toBeVisible();
  // Le texte non envoyé survit à un rechargement, puis le brouillon disparaît une fois corrigé.
  const second = "Deuxième réponse, plus détaillée, avec un projet réalisé à Rabat.";
  await box.fill(second);
  await page.reload();
  await expect(box).toHaveValue(second);
  await page.getByRole("button", { name: "Envoyer" }).click();
  await expect(page.getByText("Comparez vos deux dernières versions")).toBeVisible();
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith("draft:")).length)).toBe(0);

  const data = await (await page.request.get("/api/export")).json();
  expect(data.resumes).toHaveLength(1);
  expect(data).not.toHaveProperty("passwordHash");

  await page.goto("/fr/compte");
  await page.getByLabel(/Saisissez votre e-mail/).fill(data.email);
  await page.getByRole("button", { name: "Supprimer mon compte et mes données" }).click();
  await page.waitForURL(/\/fr$/);
  expect((await page.request.get("/api/export")).status()).toBe(401);
});

test("administration : réservée au rôle ADMIN", async ({ page }) => {
  test.skip(!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD, "compte admin non configuré");
  await page.goto("/fr/connexion");
  await page.getByLabel("E-mail").fill(process.env.ADMIN_EMAIL!);
  await page.getByLabel("Mot de passe").fill(process.env.ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "Connexion", exact: true }).click();
  await page.waitForURL("**/tableau-de-bord");
  for (const path of ["admin", "admin/questions", "admin/consommation"]) {
    await page.goto(`/fr/${path}`);
    await expect(page.locator("h1")).toBeVisible();
    await noHorizontalScroll(page);
  }
});

test("quota journalier et pause", async ({ page }) => {
  await register(page);
  for (let i = 0; i < 4; i++) {
    await page.goto("/fr/entretiens/nouveau");
    await page.getByLabel("Poste", { exact: true }).fill("Vendeur");
    await page.getByRole("button", { name: "Lancer l'entretien" }).click();
    if (i < 3) await page.waitForURL(/\/entretiens\/c/);
  }
  await expect(page.getByText("Quota d'entretiens du jour atteint")).toBeVisible();
  await page.goto("/fr/tableau-de-bord");
  await page.getByRole("link", { name: "Reprendre" }).first().click();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText("Entretien en pause.")).toBeVisible();
  await page.getByRole("button", { name: "Reprendre" }).click();
  await expect(page.getByRole("textbox", { name: "Votre réponse" })).toBeVisible();
});

test("menu : recherche au clavier, repli mémorisé, tiroir mobile et déconnexion", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await register(page);
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("refus");
  await page.keyboard.press("Enter");
  await page.waitForURL(/\/fr\/refus$/);

  const menu = page.getByRole("complementary");
  await expect(menu.getByRole("link", { name: "Comprendre un refus" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("button", { name: "Afficher ou masquer le menu" }).click();
  await expect(menu).toHaveCount(0);
  await page.reload();
  await expect(menu).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Afficher ou masquer le menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Entraînement" }).click();
  await page.waitForURL(/\/fr\/entrainement$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("button", { name: "Menu du compte" }).click();
  await page.getByRole("menuitem", { name: "Se déconnecter" }).click();
  await page.waitForURL(/\/fr$/);
  await page.goto("/fr/tableau-de-bord");
  await expect(page).toHaveURL(/connexion/);
});

test("page ouverte avant une mise à jour du site : message clair, saisie gardée, puis rechargement", async ({ page }) => {
  // Un identifiant d'action valide mais inconnu : ce qu'envoie une page de l'ancienne version.
  const outdated = async () =>
    page.route("**/*", (route) => {
      const headers = route.request().headers();
      return headers["next-action"] ? route.continue({ headers: { ...headers, "next-action": headers["next-action"].replace(/.{8}$/, "00000000") } }) : route.fallback();
    });
  await outdated();
  await page.goto("/fr/connexion");
  await page.getByLabel("E-mail").fill("quelquun@example.com");
  await page.getByLabel("Mot de passe").fill("un-mot-de-passe");
  const answer = page.waitForResponse((r) => r.request().method() === "POST");
  await page.getByRole("button", { name: "Connexion", exact: true }).click();
  expect((await answer).status()).toBe(409);
  await expect(page.getByText("Le site vient d'être mis à jour")).toBeVisible();
  await expect(page.getByLabel("E-mail")).toHaveValue("quelquun@example.com");

  await page.unrouteAll();
  await page.getByRole("button", { name: "Recharger la page" }).click();
  await register(page);

  // Sans formulaire : l'écran d'erreur propose de recharger.
  await page.goto("/fr/entretiens/nouveau");
  await page.getByLabel("Poste", { exact: true }).fill("Vendeur");
  await page.getByRole("button", { name: "Lancer l'entretien" }).click();
  await page.waitForURL(/\/entretiens\/c/);
  await expect(page.getByText("Question 1 sur 5")).toBeVisible();
  await outdated();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText("Le site vient d'être mis à jour")).toBeVisible();
  await page.unrouteAll();
  await page.getByRole("button", { name: "Recharger la page" }).click();
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByRole("button", { name: "Reprendre" })).toBeVisible();

  // Déconnexion : la page se recharge seule, puis le bouton fonctionne.
  await outdated();
  const logout = async () => {
    await page.getByRole("button", { name: "Menu du compte" }).click();
    await page.getByRole("menuitem", { name: "Se déconnecter" }).click();
  };
  await Promise.all([page.waitForEvent("load"), logout()]);
  await page.unrouteAll();
  await logout();
  await page.waitForURL(/\/fr$/);
});

test("jeux de concentration : partie, pause, record et export", async ({ page }) => {
  await register(page);
  await page.goto("/fr/entrainement");
  await page.getByRole("link", { name: /Question éclair/ }).click();
  await page.getByText("Sans chrono", { exact: true }).click();
  await page.getByRole("button", { name: "Jouer" }).click();
  const questions = gamePool("eclair", "fr");
  for (let i = 1; i <= 5; i++) {
    await expect(page.getByText(`Manche ${i} sur 5`)).toBeVisible();
    const shown = await page.locator("main p[tabindex]").innerText();
    await page.getByRole("button", { name: "J'ai lu" }).click();
    await expect(page.getByText(shown)).toHaveCount(0);
    await page.getByRole("button", { name: questions.find((q) => q.text === shown)!.options[0] }).click();
    await page.getByRole("button", { name: "Continuer" }).click();
  }
  await expect(page.getByRole("img", { name: "Score de la partie : 100/100" })).toBeVisible();
  await page.getByRole("link", { name: "Retour aux exercices" }).click();
  await expect(page.getByText("Record : 100/100")).toBeVisible();

  // Une erreur coûte un quart de la manche ; la pause cache la partie.
  await page.getByRole("link", { name: /L'ordre STAR/ }).click();
  await page.getByRole("button", { name: "Jouer" }).click();
  const stories = gamePool("star", "fr");
  for (let i = 1; i <= 3; i++) {
    await expect(page.getByText(`Manche ${i} sur 3`)).toBeVisible();
    const title = await page.locator("main p > span.font-display").innerText();
    const steps = stories.find((s) => s.text === title)!.options;
    if (i === 1) {
      await page.getByRole("button", { name: steps[3] }).click();
      await expect(page.getByText(/Ce n'est pas «\sSituation\s»/)).toBeVisible();
      await page.getByRole("button", { name: "Pause" }).click();
      await expect(page.getByRole("button", { name: steps[0] })).toBeHidden();
      await page.getByRole("button", { name: "Reprendre" }).click();
    }
    for (const step of steps) await page.getByRole("button", { name: step }).click();
    await page.getByRole("button", { name: "Continuer" }).click();
  }
  await expect(page.getByRole("img", { name: "Score de la partie : 92/100" })).toBeVisible();
  await noHorizontalScroll(page);
  const data = await (await page.request.get("/api/export")).json();
  expect(data.gameScores.map((g: { score: number }) => g.score).sort()).toEqual([100, 92]);
});

test("jeu chronométré : le temps écoulé compte comme une erreur", async ({ page }) => {
  await register(page);
  await page.goto("/ar/entrainement/jeux/precis");
  await page.getByRole("button", { name: "العب" }).click();
  await expect(page.getByText(/انتهى الوقت/)).toBeVisible();
  await page.getByRole("button", { name: "متابعة" }).click();
  // En arabe, « دقيق » est à gauche : la flèche gauche le choisit.
  const sentence = await page.locator("main div[tabindex] p").innerText();
  const precise = gamePool("precis", "ar").find((s) => s.text === sentence)!.options[0] === "precise";
  await page.keyboard.press(precise ? "ArrowLeft" : "ArrowRight");
  await expect(page.getByText(/إجابة صحيحة/)).toBeVisible();
  await expect(page.getByText("الجولة 3 من 10")).toBeVisible();
  await page.goto("/fr/entrainement/jeux/inconnu");
  await expect(page.getByText("Page introuvable.")).toBeVisible();
});

test("écran d'ouverture : une fois par onglet, puis la page est utilisable", async ({ page }) => {
  await page.goto("/fr", { waitUntil: "commit" });
  const splash = page.locator(".splash");
  await expect(splash).toBeVisible();
  await expect(splash).toBeHidden();
  await page.reload();
  await expect(splash).toBeHidden();
  await page.getByRole("link", { name: "Se connecter" }).click();
  await expect(page.getByLabel("E-mail")).toBeVisible();
});
