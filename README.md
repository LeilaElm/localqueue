# LocalQueue

Application SaaS de gestion de file d'attente virtuelle par QR code pour commerces physiques (coiffeurs, medecins, restaurants).

## Stack

- Next.js 14 (App Router, TypeScript strict)
- Supabase (Postgres, Realtime, Auth, RLS)
- Tailwind CSS
- Stripe Billing (abonnements)
- Twilio SMS
- Zod
- qrcode

## Prerequis

- Node.js 20+
- npm 10+
- Projet Supabase
- Compte Stripe (mode test pour commencer)
- Compte Twilio (mode test possible)

## Installation locale

```bash
npm install
cp .env.example .env.local
```

Renseigne ensuite les variables dans `.env.local`.

## Variables d'environnement

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=
STRIPE_SECRET_KEY=
STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRICE_STARTER=
STRIPE_PRICE_PRO=
STRIPE_PRICE_CHAIN=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Base de donnees Supabase

Les migrations sont dans :

- `supabase/migrations/001_initial.sql`
- `supabase/migrations/002_queue_hardening.sql`

Execution rapide via dashboard Supabase :

1. Ouvre **SQL Editor**
2. Cree une nouvelle query
3. Execute `001_initial.sql`, puis `002_queue_hardening.sql`
4. Clique **Run**

Cette migration cree les tables `shops`, `services`, `queue_entries`, active RLS et ajoute les policies.

## Lancer le projet

```bash
npm run dev
```

Ouvre [http://localhost:3000](http://localhost:3000).

Build de verification :

```bash
npm run build
```

## Flux fonctionnels

- Auth commercant en magic link (`/login`, `/register`)
- Creation auto du shop au premier login via callback auth
- Dashboard temps reel (`/dashboard`)
- Page client publique mobile (`/q/[shopSlug]`)
- SMS Twilio sur join/call
- QR code telechargeable HD (`/dashboard/qrcode`)
- Checkout + portail Stripe (`/dashboard/settings`)

## Configuration Stripe

### 1) Products / Prices

Cree 3 prix recurrents mensuels et reporte leurs IDs :

- starter -> `STRIPE_PRICE_STARTER` (19 EUR)
- pro -> `STRIPE_PRICE_PRO` (49 EUR)
- chain -> `STRIPE_PRICE_CHAIN` (79 EUR)

### 2) Webhook Stripe

Endpoint local/dev :

- `POST /api/stripe/webhook`

Events recommandes :

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`

Copie le signing secret dans `STRIPE_WEBHOOK_SECRET`.

## Configuration Twilio

Webhook status callback (optionnel mais recommande) :

- `POST /api/sms`

Le projet loggue les erreurs d'envoi SMS sans bloquer le parcours utilisateur.

## Deploiement Vercel

1. Push le repo sur GitHub/GitLab/Bitbucket
2. Import du projet dans Vercel
3. Configure toutes les variables d'environnement (Production + Preview)
4. Deploy
5. Mets `NEXT_PUBLIC_APP_URL` sur l'URL publique Vercel
6. Mets a jour les webhooks Stripe/Twilio vers ton domaine Vercel

## Checklist post-deploiement

- [ ] `npm run build` passe en local
- [ ] migration SQL appliquee sur la base cible
- [ ] auth magic link fonctionne sur domaine prod
- [ ] join queue et realtime ok sur `/q/[slug]`
- [ ] SMS join/call recus en conditions reelles
- [ ] checkout Stripe + webhook + portail ok
- [ ] redirection `/dashboard/upgrade` valide en cas d'abonnement expire

## Scripts utiles

- `npm run dev` : demarrage local
- `npm run build` : build production
- `npm run start` : run de la build
- `npm run lint` : lint ESLint
