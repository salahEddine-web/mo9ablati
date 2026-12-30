# Mo9ablati — Architecture

## 1. Vue d'ensemble

```
Navigateur ── React (Server + Client Components), Web Speech API
    │  Server Actions (formulaires)     Route Handlers (streaming, export, upload)
    ▼
Next.js
    ├─ src/server/services accès aux données ; chaque requête filtre par userId
    ├─ src/server/ai       seul appel à l'API Claude (module "server-only")
    ├─ PostgreSQL (Prisma)
    └─ Stockage privé des CV (Vercel Blob en prod, disque en local)
```

Trois règles :

1. Les composants client n'accèdent jamais à la base ; la logique est dans les services serveur.
2. Une ressource appartenant à un autre utilisateur renvoie **404**, pas 403.
3. Le rôle ADMIN est revérifié en base à chaque action. `proxy.ts` ne sert qu'aux redirections et à la langue.

## 2. Choix techniques

| Sujet | Choix | Raison |
|---|---|---|
| Next.js | 16.5.3 (dernière stable) | App Router, `proxy.ts` remplace `middleware.ts` |
| Prisma | **épinglé sur 7.x** | La 8 est sortie (8.0.1) mais elle est très récente et je ne l'ai pas évaluée ; le schéma est validé avec la 7 |
| Auth | Auth.js v5, sessions JWT, mots de passe en Argon2id | Demandé ; voir décision A |
| Extraction PDF | `unpdf` | Fonctionne en serverless |
| Upload CV | Envoi direct du navigateur vers le stockage privé | Vercel limite le corps d'une requête à 4,5 Mo, alors que le CV peut faire 5 Mo |
| Export PDF | Page d'impression dédiée (`window.print`) | Rendu correct de l'arabe ; les générateurs PDF en JS le gèrent mal (voir décision C) |
| Limite de débit | Table PostgreSQL | Pas de service supplémentaire |

## 3. Parcours d'un entretien

```
Configuration → création Interview + Q1
  boucle : brouillon auto-sauvegardé
           → réponse enregistrée EN BASE
           → appel recruteur (streaming)
           → question enregistrée
  → fin → Report PENDING → évaluation → READY ou FAILED
```

- **Reprise après rechargement** : la base fait foi. La page relit l'entretien ; si la dernière réponse n'a pas de question suivante, elle la redemande. La génération continue côté serveur même si le navigateur se déconnecte.
- **Doublons** : contraintes uniques `(interviewId, position)` et `(questionId, attempt)`.
- **Relances** : au plus 1 par question principale (2 en style exigeant). Elles ne comptent pas dans les 5, 10 ou 15 questions. Le serveur applique la limite, pas le modèle.
- **Minuteur** : calculé à partir de `startedAt` et `pausedSeconds`.

## 4. IA

### Modèle et appels

`claude-opus-5-6` par défaut, réglable par variables d'environnement (`AI_MODEL_RECRUITER`, `AI_MODEL_EVALUATOR`). L'effort est toujours explicite : `low` pour le recruteur, `medium` pour l'évaluateur, à ajuster sur des essais réels.

Deux prompts système distincts et figés (compatibles avec le cache de prompt) :

- **Recruteur** : texte en streaming. Première ligne = marqueur `[QUESTION]` ou `[RELANCE]`, retiré par le serveur avant affichage. Reste dans son rôle, aucun conseil, sujets discriminatoires interdits.
- **Évaluateur** : sortie structurée (schéma Zod), ne voit que la transcription et le contexte, jamais la consigne de style du recruteur.

### Fiabilité

- Sortie invalide, `schema_enforcement_failed` ou erreur d'analyse : **une** nouvelle tentative, puis `Report.status = FAILED` avec un bouton « Réessayer ».
- `stop_reason: "refusal"` : toujours vérifié. Repli côté serveur activé (`fallbacks: "default"`, en bêta).
- La citation d'une réponse doit être un extrait exact de celle-ci, sinon elle est rejetée.
- Version améliorée : uniquement des faits présents dans le CV ou les réponses ; sinon un champ `[à compléter]`.
- Le score global et la décision sont calculés par le serveur : ≥ 70 Retenu, 50–69 À revoir, < 50 Refusé. Le modèle fournit les notes par critère et les raisons.

### Injection de consignes

CV, offre et réponses sont placés dans des messages utilisateur, entre balises, jamais dans le prompt système. Les balises fermantes présentes dans ces textes sont neutralisées. Le modèle n'a aucun outil : une injection réussie ne peut au pire que fausser le contenu de la session de son auteur.

### Coût

Tarifs par million de jetons (entrée / sortie) : Opus 5.6 4 $ / 20 $ ; Sonnet 5.6 2 $ / 10 $ ; Haiku 5.5 0,10 $ / 0,50 $ (jusqu'à 100 000 jetons en entrée).

**Estimation non mesurée** pour un entretien de 10 questions avec rapport : environ 0,50 à 0,75 $ avec Opus, la moitié avec Sonnet. Chaque appel est journalisé dans `UsageLog` pour remplacer cette estimation par des chiffres réels.

Note : Opus 5.6 implique une conservation des données de 30 jours côté Anthropic. À mentionner dans la politique de confidentialité.

## 5. Modèle de données

Schéma complet : [`prisma/schema.prisma`](../prisma/schema.prisma).

```
User ─1:1─ Profile
  ├─< Account
  ├─< Resume
  ├─< Interview ─< Question ─< Answer
  │       └─1:1─ Report
  ├─< RefusalAnalysis ─< Interview (entraînement ciblé)
  └─< UsageLog
QuestionBank ─< Question
RateLimit (autonome)
```

- Supprimer un utilisateur supprime tout son contenu en cascade. Les fichiers CV sont effacés par le code **avant** la suppression en base. `UsageLog` est anonymisé (`userId = null`).
- Un exercice isolé est un `Interview` de type `PRACTICE` : refaire une réponse crée un nouvel `Answer.attempt`, ce qui permet la comparaison sans table supplémentaire.
- Ajouts par rapport à la liste demandée : `Account` (Google) et `RateLimit`.

## 6. Structure des dossiers

```
prisma/          schema.prisma, migrations/, seed.ts
src/app/         [locale]/ (pages), actions/ (Server Actions), api/ (routes)
src/components/  ui/ (style shadcn), app/ (fonctionnalités)
src/server/      ai/ (client, prompts, schémas, IA simulée), services/, auth, stockage
src/lib/         logique pure et validation Zod (testées)
src/i18n/        traductions et routage des langues
tests/           unit/ (Vitest), e2e/ (Playwright)
```

## 7. Langues, voix, accessibilité

- Interface en français, arabe (RTL) et anglais. La darija est une langue **d'entretien**, écrite en caractères arabes.
- RTL : attribut `dir` sur `<html>` et classes logiques Tailwind (`ms-`, `pe-`, `start-`).
- Voix : la reconnaissance vocale manque sur certains navigateurs (Firefox notamment) et les voix arabes ou darija varient selon l'appareil. Dans ces cas, repli sur le texte. Certains navigateurs envoient l'audio à un service distant : l'utilisateur en est informé avant d'activer le micro.

## 8. Sécurité

- Validation Zod à chaque entrée serveur ; vérification de propriété dans la couche des services.
- CV : type vérifié par les premiers octets (`%PDF`), 5 Mo maximum, stockage privé.
- Quota journalier d'entretiens et limite de débit sur l'authentification, l'upload et les appels IA.
- Pas de liaison automatique entre un compte mot de passe et un compte Google de même e-mail.

## 9. Décisions retenues

Auth.js (comme demandé), export PDF par impression, `claude-opus-5-6`, 3 entretiens par jour, pas de réinitialisation de mot de passe pour l'instant.
