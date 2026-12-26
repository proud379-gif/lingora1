# LINGORA

**Learn Languages. Build Your World.**

LINGORA is a commercial-grade, CEFR-aligned language learning SaaS platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and a normalized relational database architecture supporting **Supabase (PostgreSQL + Auth + RLS + Storage)** as well as an embedded zero-config **Node SQLite (`node:sqlite`)** runtime for instant local verification.

---

## Core Architecture & Capabilities

- **Design System & Open-Source UI Architecture**:
  - Vibrant international EdTech palette combining Blue (`#4263EB`), Violet (`#7257E8`), Mint (`#20B486`), Amber (`#F4B544`), and Pink (`#EC4899`) over clean `#F7F8FC` / `#FFFFFF` surfaces.
  - Built with verified commercial-friendly **MIT-licensed** UI primitives & motion components: **Framer Motion (`framer-motion` v11, MIT)**, **Magic UI patterns (`BlurFade`, `NumberTicker`, `BorderBeam`, `DotPattern`, MIT)**, **shadcn/ui + Radix UI primitives (`@radix-ui/react-progress`, `@radix-ui/react-tabs`, `@radix-ui/react-slot`, `class-variance-authority`, MIT)**, and **Lucide React (ISC)**. *(React Bits was audited and found to carry MIT + Commons Clause v1.0, so pure-MIT libraries were selected for clean commercial ownership transfer.)*
- **Authentication & Security**:
  - Landing, Login (remember me, show/hide password, validation), Registration (terms acceptance, strong password validation), Forgot Password, Password Reset, and Email Verification flows.
  - Cryptographically signed HTTP-only sessions + `bcryptjs` password hashing in SQLite mode, or native Supabase Auth + Google OAuth when Supabase keys are configured.
  - Strict server-side Role-Based Access Control (`learner` vs `admin`).
- **CEFR Onboarding & 7-Language Curriculum**:
  - Guided onboarding for interface language, target language (`English`, `Chinese`, `Japanese`, `Korean`, `French`, `Spanish`, `German`), CEFR proficiency (`A1`–`C2`), learning goals, and daily time targets.
  - Structured tracks across Vocabulary, Grammar, Listening, Speaking, Reading, and Writing.
- **9 Interactive Exercise Engines**:
  - Multiple choice, Fill in the blanks, Word matching, Sentence ordering, Listening comprehension (Web Speech synthesis with speed control), Translation/Writing, Pronunciation practice (Web Speech recognition + graceful fallback), True or false, and Reading comprehension.
  - Server-side answer evaluation (`/api/exercises/check`), explanations, and atomic progress persistence (`/api/lessons/[lessonId]/complete`).
- **Spaced Repetition & Subtle Gamification**:
  - SM-2 spaced repetition flashcard deck (`/vocabulary`) with audio playback and dynamic review intervals.
  - XP points, continuous daily streaks, daily missions, achievement unlocks, 7-day activity chart, and weekly/global/friends leaderboards with granular privacy controls.
- **Subscription & Payment Architecture**:
  - Free vs Pro entitlement enforcement across curriculum & API routes.
  - Server-side Stripe Checkout (`/api/billing`) and HMAC-verified webhook handler (`/api/billing/webhook`). Clearly reports required Stripe credentials when unconfigured—no fake payment bypasses.
- **Administrator Console (`/admin`)**:
  - Role-gated admin workspace to manage users, roles, subscriptions, languages, CEFR levels, lessons, vocabulary, quiz questions, moderation reports, and leaderboard settings.

---

## Project Structure

```text
lingora/
├── .github/workflows/ci.yml           # GitHub Actions (typecheck, lint, build)
├── .env.example                       # Environment template (no secrets)
├── supabase/migrations/
│   ├── 0001_initial_schema.sql        # Normalized PostgreSQL schema
│   └── 0002_rls_policies.sql          # Row Level Security + Storage policies
├── src/
│   ├── app/
│   │   ├── api/                       # REST API routes (auth, curriculum, exercises, social, billing, admin)
│   │   ├── admin/page.tsx             # Role-gated Administrator Console
│   │   ├── dashboard/page.tsx         # Personalized Learner Dashboard
│   │   ├── forgot-password/page.tsx
│   │   ├── leaderboard/page.tsx       # Weekly, Global, Friends leaderboards & invites
│   │   ├── learn/
│   │   │   ├── page.tsx               # 7-language CEFR curriculum explorer
│   │   │   └── [lessonId]/page.tsx    # Interactive lesson & 9-type exercise studio
│   │   ├── login/page.tsx
│   │   ├── onboarding/page.tsx
│   │   ├── pricing/page.tsx           # Subscription plans & Stripe integration status
│   │   ├── profile/page.tsx           # Learner record, achievements & privacy controls
│   │   ├── register/page.tsx
│   │   ├── reset-password/page.tsx
│   │   ├── verify-email/page.tsx
│   │   └── vocabulary/page.tsx        # SM-2 flashcards & spaced repetition
│   ├── components/
│   │   ├── landing/InteractivePreview.tsx
│   │   ├── learning/ExerciseRunner.tsx
│   │   └── ui/                        # AppShell, LingoraLogo
│   ├── lib/
│   │   ├── auth/session.ts            # Session signing, RBAC guards
│   │   ├── db/                        # SQLite & Supabase clients + seed curriculum
│   │   ├── env.ts                     # Server/client configuration flags
│   │   └── gamification/srs.ts        # SM-2, exercise evaluator, achievements, missions
│   └── types/lingora.ts               # Shared TypeScript domain contracts
└── package.json
```

---

## Local Setup Instructions

### Prerequisites
- Node.js `>= 22.x` (uses built-in `node:sqlite` for zero-config relational local storage) or Node `20.x` when connecting directly to Supabase.
- npm `>= 10.x`

### 1. Install Dependencies & Configure Environment
```bash
cp .env.example .env.local
npm install
```
Edit `.env.local` and set a strong `LINGORA_SESSION_SECRET`.

### 2. Start Development Server
```bash
npm run dev
```
Open `http://localhost:3000`. On first boot in local SQLite mode, `src/lib/db/sqlite.ts` automatically creates `./data/lingora.db`, applies all tables and foreign keys, and seeds the 7-language CEFR curriculum plus sample community accounts.

### Seeded Local Accounts (Development Database)
- **Learner Account**: `alex@lingora.app` / `Lingora2026!`
- **Administrator Account**: `admin@lingora.app` / `AdminLingora2026!`

*(Change or remove seeded accounts before deploying to a live commercial environment.)*

---

## Production Configuration (Firebase Google Auth + Supabase + Stripe + Email)

### Firebase Authentication & Firestore (Google Sign-In)
1. Create a project in [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication → Sign-in method → Google** and add your authorized domains (`localhost`, `127.0.0.1`, and your production domain).
3. Create a **Cloud Firestore** database and deploy [`firestore.rules`](./firestore.rules) so learners can read/update only their own `/users/{uid}` document without escalating roles.
4. Register a Web App in Firebase Project Settings and copy the client configuration values into `.env.local`:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
5. Store sensitive Google OAuth / Firebase Admin credentials strictly in server-only environment variables (`GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`)—never in client code or `NEXT_PUBLIC_*` variables.

### Supabase (PostgreSQL, RLS, Storage — Optional Database Backend)
1. Create a new Supabase project.
2. Execute `supabase/migrations/0001_initial_schema.sql` and `supabase/migrations/0002_rls_policies.sql` in the Supabase SQL Editor (or via `supabase db push`).
3. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` or your hosting provider's environment settings.

### Stripe Subscriptions
To activate paid Pro upgrades:
1. Create Monthly and Annual recurring prices in Stripe.
2. Configure webhook endpoint `https://your-domain.com/api/billing/webhook` listening for `checkout.session.completed`.
3. Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_PRO_MONTHLY_PRICE_ID`, and `STRIPE_PRO_YEARLY_PRICE_ID`.

---

## Quality Checks & Deployment

```bash
# TypeScript strict verification
npm run typecheck

# ESLint verification
npm run lint

# Production build
npm run build
```

Deploy directly to **Vercel**, **Cloudflare**, or any Node.js container host by setting the environment variables from `.env.example` and running `npm run build && npm run start`.
