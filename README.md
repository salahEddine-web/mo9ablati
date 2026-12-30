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

1. Mettez le projet sur un dépôt GitHub **privé** (le fichier `.env` est exclu par `.gitignore`), puis importez-le dans Vercel.
2. Ajoutez une base PostgreSQL (Neon via le Marketplace Vercel) et un stockage **Blob privé**.
3. Renseignez les variables : `DATABASE_URL`, `AUTH_SECRET`, `ANTHROPIC_API_KEY`, `BLOB_READ_WRITE_TOKEN`, puis Google si besoin.
4. Depuis votre PC, avec la `DATABASE_URL` de production dans `.env` : `npm run db:deploy` puis `npm run db:seed` (sans `SEED_DEMO`).
5. Déployez. La génération du rapport est limitée à 300 secondes : activez « Fluid compute » si votre projet ne l'a pas.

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
