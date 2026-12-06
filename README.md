# Nichot — Plateforme Travail International, Immigration & Studio CV

Plateforme Next.js (App Router + TypeScript strict + Tailwind CSS v4), hébergeable sur **Vercel** avec backend **Neon PostgreSQL** (Drizzle ORM) et moteur de mise à jour automatique toutes les **« X minutes »** configurable depuis le panneau d'administration.

## Fonctionnalités clés

- **Pays & Programmes structurés** : Canada (Entrée Express, Contrat/EIMT, Arrima), Lituanie (MIGRIS, Carte Bleue UE), France (Passeport Talent), Allemagne (Chancenkarte), Chine (Visa Z), Russie (HQS / ВКС), États-Unis et Cameroun.
- **Offres d'emploi locales et internationales** : filtrage par pays, portée (international avec visa ou local), secteur et classement selon le profil utilisateur.
- **Studio CV Multi-Pays & Ciblé Offre** : formats adaptés aux règles de chaque pays (Canada sans photo, Lituanie Europass, France, Cameroun, Chine, Russie, Allemagne, USA) + alignement automatique sur une offre précise avec score ATS, lettre d'accompagnement et export PDF propre.
- **Procédures guidées monétisables** : test d'éligibilité express gratuit en 60s + checklists interactives sauvegardées + modèles de lettres officielles + packs multi-devises (`FCFA`, `EUR`, `CAD`, `USD`).
- **SEO, AIO, AEO & GEO natifs** : JSON-LD (`Article`, `FAQPage`, `JobPosting`, `HowTo`, `WebSite`), `/sitemap.xml` dynamique, `/robots.txt` optimisé moteurs IA, `/llms.txt` et rendu HTML sémantique propre sans traces IA.
- **Synchronisation toutes les « X minutes »** : configurable dans `/admin` (`intervalMinutes`), exécutée par Vercel Cron (`/api/v1/cron/sync`) et journalisée dans `sync_logs`.

## Installation & Configuration

1. Copier `.env.example` vers `.env.local` et renseigner votre chaîne de connexion Neon PostgreSQL :
   ```bash
   DATABASE_URL="postgresql://..."
   AUTH_SECRET="une-cle-secrete-longue-et-aleatoire"
   CRON_SECRET="un-secret-cron-vercel"
   ADMIN_EMAIL="admin@nichot.com"
   ADMIN_PASSWORD="ChangeMe2026!"
   ```
   *(En l'absence de `DATABASE_URL` en local, un store JSON local `.nichot-local-db.json` prend automatiquement le relais pour permettre les tests immédiats.)*

2. Installer les dépendances et lancer les vérifications :
   ```bash
   npm install
   npm run db:push   # si DATABASE_URL Neon configuré
   npm run db:seed
   npm test
   npm run typecheck
   npm run build
   ```

3. **Synchronisation externe (`cron-job.org`) :**
   Sur le plan Vercel Hobby, créez une tâche gratuite sur [cron-job.org](https://cron-job.org) pointant vers :
   - URL : `https://votre-domaine.vercel.app/api/v1/cron/sync`
   - Fréquence : toutes les 1 ou 5 minutes
   - Header HTTP : `Authorization: Bearer <VOTRE_CRON_SECRET>` (ou paramètre `?secret=<VOTRE_CRON_SECRET>`)
   L'API respectera automatiquement l'intervalle en **« X minutes »** configuré dans `/admin`.

4. Démarrer en local :
   ```bash
   npm run dev
   ```
