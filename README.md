<div align="center">

<p>
  <img src="apps/web/public/organizations/RBMI.svg" alt="RBMI Group" height="44" />
  &nbsp;&nbsp;&nbsp;
  <img src="https://frfzucbqqeyngpywxgot.supabase.co/storage/v1/object/public/public-photos/organizations/RBCET.jpg" alt="RBCET" height="44" />
  &nbsp;&nbsp;&nbsp;
  <img src="https://frfzucbqqeyngpywxgot.supabase.co/storage/v1/object/public/public-photos/organizations/sdc_logo.png" alt="Software Development Cell" height="44" />
  &nbsp;&nbsp;&nbsp;
  <img src="apps/web/public/logo-light.svg" alt="Collaborators" height="44" />
</p>

# Collaborators

**Official Engineering Workspace, Project Management & Recruitment Platform**  
*Software Development Cell (SDC) · Nucleus Cell · RBCET · RBMI Group of Institutions*

[![Frontend](https://img.shields.io/badge/Frontend-Vercel-111111?style=flat-square&logo=vercel)](https://collaborators-mu.vercel.app)
[![Backend](https://img.shields.io/badge/Backend-Render-111111?style=flat-square&logo=render)](https://collaborators-sdc.onrender.com/api/v1/health)
[![Database](https://img.shields.io/badge/Database-Supabase_PostgreSQL-111111?style=flat-square&logo=supabase)](https://supabase.com)
[![Cache](https://img.shields.io/badge/Cache_%26_Security-Upstash_Redis-111111?style=flat-square&logo=redis)](https://upstash.com)
[![Email](https://img.shields.io/badge/Email-Resend-111111?style=flat-square)](https://resend.com)

</div>

---

## Overview

**Collaborators** is a full-stack workspace built by the **Software Development Cell (SDC)** at **RBCET** (under Nucleus Cell & RBMI Group of Institutions). It unifies internal engineering operations—projects, teams, tasks, protected documentation, analytics, and leaderboards—alongside a gated recruitment pipeline and proctored candidate exam portal.

### Institutional Hierarchy

```text
RBMI Group of Institutions  →  RBCET  →  Nucleus Cell  →  Software Development Cell (SDC)
```

### Live Deployments

- **Web App:** https://collaborators-mu.vercel.app
- **API Health:** https://collaborators-sdc.onrender.com/api/v1/health

---

## Architecture

```mermaid
flowchart LR
  User["Browser (React 19 + Vite)"] --> Vercel["Vercel Edge CDN"]
  Vercel --> API["Express 5 + TypeScript API (Render)"]
  API --> DB["Supabase PostgreSQL (Prisma 6)"]
  API --> Storage["Supabase Storage (Private Docs + Public Photos)"]
  API --> Redis["Upstash Redis (Sessions, Rate Limit, DDoS, OTK)"]
  API --> Email["Resend Email API"]
```

---

## Key Features

### Public Landing Page
- **Organizations Chain:** `RBMI → RBCET → Nucleus Cell → SDC`
- **Leadership & Directory:** Head of SDC, Founding Team (4 founders), and live **Members Directory** (`GET /api/v1/public/members`) showing active & inactive mentors/developers with role-based links (**Developers:** GitHub + LinkedIn; **Mentors:** LinkedIn only)
- **Completed Projects Showcase:** Strictly `COMPLETED` projects only (`GET /api/v1/public/projects`) with team details, clickable member links, manual GitHub/live preview image, and `live_url` (**GitHub repo URLs are never exposed publicly**)
- **Conditional Recruitment Intake:** `#apply` form and Exam Portal links stay hidden unless a live drive / scheduled exam is active
- **Resume-First Application Flow:** Compact form (`Full Name`, `Year/Branch`, `Resume PDF`, 50-word `About`) that generates an ATS-friendly Swiss-editorial **SDC Application Resume PDF** featuring RBCET, SDC, and Collaborators logos

### Role-Based Dashboards (`ADMIN` · `MENTOR` · `DEVELOPER`)
- **Projects & Teams:** Full lifecycle management, squad assignments (Mentor, Team Leader, Developers), milestones, progress tracking, and `live_url` showcase support
- **Tasks & Reviews:** Task assignment, PR link submissions, mentor verification queue, overdue tracking, and leaderboard rankings
- **Protected Documentation:** Encrypted Markdown (`.md`) storage in Supabase private bucket (`project-documents`) with live formatted PDF download, scoped strictly to Admin, assigned Mentors, and Team members
- **Analytics & Notices:** Real-time metrics, team change requests, and **live Notifications** (zero dummy data)
- **Settings & Profiles:** Recommended **GitHub avatar sync** (zero storage), optional role-based `≤ 150 KB` WebP upload (`members/mentor`, `members/developer`, `heads`), bio/GitHub/LinkedIn links, password change, and active device/session management
- **Admin Controls:** 1-click **Active / Suspend** toggle and atomic **Permanent Delete** (wipes `user_profiles`, `user_role_history`, `notifications`, `public_users`, Redis sessions, and Supabase Auth identity)

### Proctored Candidate Exam Portal
- Strictly gated by scheduled exams and **desktop/computer-only** (`Desktop Required` blocker on mobile/tablet)
- Live webcam verification inside `SystemCompatibilityModal`
- **Auto Fullscreen Lock** from `INSPECTION` through `EXAM` submission
- **Google MediaPipe `FaceDetector`** (`@mediapipe/tasks-vision`): real-time face presence & multi-face checks every 1s, soft alert beep, `Violation X/5` counter, **auto-submit after 5 strikes**
- **Fullscreen Exit Guard:** 5-second countdown auto-submit
- **Auto Exit & Redirect:** Automatically exits fullscreen and redirects to `/` upon submission

---

## Security & Hardening

| Layer | Implementation |
|-------|----------------|
| **Authentication** | Supabase Auth (`bcrypt` password hashing via `auth.users`), HMAC-SHA256 signed & encrypted (`enc:v1:`) session tokens, HttpOnly cookies |
| **Session Management** | Single active session per internal user, persisted in **Upstash Redis** (restart-proof), 90s frontend idle timeout w/ 5s warning, multi-tab sync, 60s silent heartbeat, 180s backend hard cap |
| **Rate Limiting & DDoS** | Atomic Upstash Redis REST pipeline (`INCR` / `PTTL` / `PEXPIRE`) + progressive IP burst quarantine (`1m → 2m → 4m → 8m`) |
| **Brute-Force Protection** | Redis login lockout: **5 failed attempts** (`email + IP`) → **15-minute lockout** |
| **One-Time Keys (OTK)** | Redis-backed single-use token service + candidate exam passkey mirroring |
| **SQL Injection Safety** | Prisma ORM parameterized queries everywhere + strict Zod input validation |
| **Surface Hardening** | Public `/doc` & `/doc.json` disabled, stack trace leaks suppressed, HTTPS redirect in production, `X-Frame-Options: DENY`, `CSP: frame-ancestors 'none'`, `sourcemap: false`, browser Back/Forward history lock |
| **Theme Isolation** | Monochrome black/white/gray dark mode + warm off-white light mode; adaptive `logo-light.svg` / `logo-dark.svg`; Landing (`/`) and Login (`/login`) isolated from dashboard dark mode |

---

## Tech Stack

- **Frontend (`apps/web`):** React 19, TypeScript, Vite 6, Tailwind CSS, TanStack Query, Zustand, Lucide Icons, `@mediapipe/tasks-vision`
- **Backend (`apps/api`):** Node.js, Express 5, TypeScript, Prisma 6, Zod, Helmet, Pino, Supabase JS
- **Database & Storage:** Supabase PostgreSQL, Supabase Storage (`project-documents` private + `public-photos` public)
- **Caching & Email:** Upstash Redis (REST API, zero extra deps), Resend HTTPS Email API (zero extra deps)

---

## Project Structure

```text
Collaborators/
├── apps/
│   ├── api/                 # Express 5 + Prisma 6 backend API
│   │   ├── prisma/          # Database schema (schema.prisma)
│   │   └── src/
│   │       ├── common/      # Auth, RBAC, session service, rate limit, DDoS, lockout, OTK
│   │       ├── config/      # Env validation & Pino logger
│   │       ├── infrastructure/  # Prisma, Upstash Redis cache/limiter, Resend email
│   │       └── modules/     # users, teams, projects, tasks, assessments, recruitment, notifications
│   ├── web/                 # React 19 + Vite 6 frontend
│   │   ├── public/          # logo-light.svg, logo-dark.svg, organizations/RBMI.svg
│   │   └── src/
│   │       ├── components/  # Layout shell, BrandMark, SessionIdleGuard, shared UI primitives
│   │       ├── features/    # landing, auth, dashboard, projects, tasks, teams, users, recruitment, assessments, analytics, leaderboard, notifications, settings
│   │       └── stores/      # Zustand theme & auth stores
│   └── assets/              # Source brand SVG assets
└── README.md
```

---

## Local Development

### Prerequisites
- Node.js 20+
- npm 10+

### 1. Backend (`apps/api`)

```bash
cd apps/api
npm install
npx prisma generate
npm run dev
```

Required / optional environment variables (`.env`):

```env
PORT=4000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
DATABASE_URL=
DIRECT_URL=
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_JWT_SECRET=
SESSION_SIGNING_SECRET=
STORAGE_ENCRYPTION_KEY=

# Optional (graceful fallback when unset)
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
RESEND_API_KEY=
EMAIL_FROM=Software Development Cell <onboarding@resend.dev>
APP_PUBLIC_URL=http://localhost:5173
```

### 2. Frontend (`apps/web`)

```bash
cd apps/web
npm install
npm run dev
```

Environment variable (`apps/web/.env`):

```env
VITE_API_BASE_URL=http://localhost:4000/api/v1
```

---

## Verification & Build

```bash
# Backend type-check & build
cd apps/api && npx tsc --noEmit && npm run build

# Frontend type-check & production build
cd apps/web && npx tsc -b && npm run build
```

---

<div align="center">

Built by the **Software Development Cell (SDC)** · RBCET · RBMI Group of Institutions

</div>
