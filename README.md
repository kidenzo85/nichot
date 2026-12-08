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

4. **Confirmation de compte par code OTP & Anti-Spam (Gmail SMTP) :**
   Pour activer l'envoi réel des codes de confirmation à 6 chiffres (`smtp.gmail.com:465`) :
   - Activez la **Validation en 2 étapes** sur votre compte Google / Gmail.
   - Créez un **Mot de passe d'application** dans `Compte Google > Sécurité > Mots de passe des applications`.
   - Renseignez ces variables dans `.env.local` et dans les **Environment Variables** de Vercel :
     ```bash
     GMAIL_USER="votre.adresse@gmail.com"
     GMAIL_APP_PASSWORD="xxxx xxxx xxxx xxxx"
     MAIL_FROM="Nichot <votre.adresse@gmail.com>" # doit correspondre au même compte Gmail
     MAIL_REPLY_TO="votre.adresse@gmail.com"      # optionnel
     ENABLE_EMAIL_MX_CHECK="true"                 # optionnel en production
     ```
   - **Dispositifs anti-spam intégrés** : e-mail transactionnel pur sans aucun lien ni mot promotionnel, en-têtes RFC (`Auto-Submitted`, `X-Auto-Response-Suppress`), code OTP à 6 chiffres valide 10 min (max 5 tentatives), blocage des e-mails jetables, honeypot + contrôle de vitesse anti-bot, limitation IP par fenêtre glissante et quota de renvoi (60s / max 5 par heure).
   *(En développement local sans `GMAIL_USER` / `GMAIL_APP_PASSWORD`, le code OTP est affiché dans l'interface et la console pour faciliter les tests.)*

5. Démarrer en local :
   ```bash
   npm run dev
   ```
