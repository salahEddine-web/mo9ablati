# Mo9ablati

Entraînement aux entretiens d'embauche avec un recruteur IA (Next.js 16, TypeScript, PostgreSQL, API Claude).

## Installation sur votre PC

**Il faut :** [Node.js 22 ou plus récent](https://nodejs.org) et une base PostgreSQL : soit [Docker Desktop](https://www.docker.com/products/docker-desktop/), soit une base gratuite en ligne ([Neon](https://neon.tech), par exemple).

Ouvrez un terminal **dans le dossier `mo9ablati`**.

1. Installer les dépendances :

   ```bash
   npm install
   ```

2. Créer le fichier de configuration (`copy` sous Windows, `cp` sous macOS ou Linux) :

   ```bash
   copy .env.example .env
   ```

3. Générer un secret, puis le coller dans `.env` à la ligne `AUTH_SECRET` :

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

4. Démarrer la base avec Docker (avec une base en ligne, mettez plutôt son adresse dans `DATABASE_URL`) :

   ```bash
   docker compose up -d
   ```

5. Créer les tables et les données de départ :

   ```bash
   npm run db:deploy
   ```

   ```bash
   npm run db:seed
   ```

6. Lancer l'application, puis ouvrir <http://localhost:3000> :

   ```bash
   npm run dev
   ```

Avec `AI_FAKE=1` (valeur par défaut), l'application fonctionne **sans clé API** : les réponses de l'IA sont simulées.

**Pour la vraie IA :** créez une clé sur <https://platform.claude.com>, puis mettez dans `.env` `ANTHROPIC_API_KEY="..."` et `AI_FAKE=0`, et relancez. Chaque entretien est alors facturé sur votre compte.

### Comptes

- **Administrateur :** remplissez `ADMIN_EMAIL` et `ADMIN_PASSWORD` dans `.env`, puis relancez `npm run db:seed`.
- **Démonstration :** ajoutez `SEED_DEMO=1`, puis relancez le seed. Compte `demo@mo9ablati.test`, mot de passe `demo-mo9ablati`. Ne l'utilisez jamais en production.

## Variables d'environnement

| Variable | Rôle | Obligatoire |
|---|---|---|
| `DATABASE_URL` | PostgreSQL | oui |
| `AUTH_SECRET` | Signature des sessions | oui |
| `AUTH_TRUST_HOST` | `true` hors Vercel | en local |
| `ANTHROPIC_API_KEY` | API Claude (serveur uniquement) | sauf démo |
| `AI_MODEL_RECRUITER`, `AI_MODEL_EVALUATOR` | Modèles (`claude-opus-5-6` par défaut) | non |
| `AI_FAKE` | `1` = IA simulée (ignoré sur Vercel) | non |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Connexion Google | non |
| `DAILY_INTERVIEW_QUOTA` | Entretiens par jour (3) | non |
| `BLOB_READ_WRITE_TOKEN` | Stockage privé des CV | sur Vercel |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SEED_DEMO` | Utilisées par le seed | non |

Google : URL de redirection `https://VOTRE-DOMAINE/api/auth/callback/google` (en local : `http://localhost:3000/api/auth/callback/google`).

## Déploiement sur Vercel

1. Sur [vercel.com/new](https://vercel.com/new), connectez GitHub et importez le dépôt `mo9ablati`.
2. Avant de déployer, ajoutez les variables :
   - `AUTH_SECRET` : un secret généré (voir l'installation) ;
   - `ANTHROPIC_API_KEY` : votre clé. L'IA simulée est désactivée sur Vercel, les entretiens ne marchent donc pas sans clé ;
   - `ADMIN_EMAIL` et `ADMIN_PASSWORD` (facultatif, 10 caractères minimum).
3. Dans l'onglet **Storage** du projet, ajoutez une base **Neon (PostgreSQL)** et un stockage **Blob privé**, reliés au projet. Vérifiez dans les variables que `DATABASE_URL` et `BLOB_READ_WRITE_TOKEN` existent.
4. Lancez (ou relancez) le déploiement. En production, le build crée les tables et la banque de questions. Si le premier déploiement a échoué faute de base, relancez-le après l'étape 3.
5. La génération du rapport peut durer jusqu'à 300 secondes : activez « Fluid compute » s'il ne l'est pas.

## IA gratuite avec Gemini (facultatif)

1. Créez une clé sur [aistudio.google.com/apikey](https://aistudio.google.com/apikey).
2. Dans `.env` (et sur Vercel) : `AI_PROVIDER="gemini"`, `GEMINI_API_KEY="..."`, et en local `AI_FAKE=0`.
3. Redémarrez.

L'offre gratuite limite le nombre de requêtes, et Google peut utiliser les données envoyées (CV, réponses) pour améliorer ses produits. Si `gemini-flash-latest` est surchargé, à court de quota ou muet pendant quelques secondes, l'application essaie aussi `gemini-flash-lite-latest` et garde le premier qui répond. Pour utiliser d'abord ce modèle plus léger : `GEMINI_MODEL="gemini-flash-lite-latest"`. Les conditions de l'API Gemini exigent des utilisateurs majeurs. Pour revenir à Claude, videz `AI_PROVIDER`.

## Caméra pendant l'entretien

Facultative. L'image est analysée dans le navigateur avec MediaPipe : cadrage, regard vers l'écran et mouvements de tête. Aucune image n'est envoyée ni enregistrée, aucune émotion n'est déduite, et ces mesures ne changent pas le score. Le navigateur télécharge le modèle depuis `storage.googleapis.com`. La règle `connect-src` de `next.config.ts` bloque les mesures d'usage que MediaPipe enverrait à Google.

## Voix naturelles (facultatif)

1. Sur [portal.azure.com](https://portal.azure.com), créez une ressource **Speech** (le niveau gratuit F0 suffit pour essayer).
2. Dans « Keys and Endpoint », copiez une clé et la région (ex. `westeurope`).
3. Renseignez `AZURE_SPEECH_KEY` et `AZURE_SPEECH_REGION` dans `.env` et sur Vercel, puis redémarrez.

Sans ces variables, ou si Azure ne répond pas, l'application utilise la voix du navigateur.

## Tests

```bash
npm run lint
```

```bash
npm run typecheck
```

```bash
npm test
```

Les tests de bout en bout demandent une base **locale** et une version construite :

```bash
npm run build
```

```bash
npx playwright install chromium
```

```bash
npm run test:e2e
```

## Ce qui n'a pas été vérifié

- **La vraie API Claude n'a jamais été appelée** (pas de clé) : le code a été testé contre un faux serveur. Faites un entretien complet avec votre clé avant d'ouvrir l'application à d'autres.
- La connexion Google, le déploiement Vercel et le stockage Vercel Blob.
- Le mode voix avec un vrai micro. Il dépend du navigateur (Chrome et Edge conseillés).
- Les traductions arabes et les questions en darija doivent être relues par une personne.
- Aucun audit d'accessibilité WCAG AA complet.

## Limites connues

- Pas de réinitialisation du mot de passe ni de vérification d'e-mail.
- L'export PDF passe par l'impression du navigateur (« Enregistrer en PDF »).
- La banque de questions de départ est petite (11 par langue) : complétez-la dans l'administration.

Architecture : [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).
