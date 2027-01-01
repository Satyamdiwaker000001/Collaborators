<div align="center">

<p>
  <img src="apps/web/public/logo-light.svg" alt="Collaborators" height="46" />
</p>

# Collaborators
<div>
  <img src="https://frfzucbqqeyngpywxgot.supabase.co/storage/v1/object/public/public-photos/organizations/RBCET.jpg" alt="RBCET" height="46" />
  &nbsp;&nbsp;&nbsp;
  <img src="https://frfzucbqqeyngpywxgot.supabase.co/storage/v1/object/public/public-photos/organizations/sdc_logo.png" alt="Software Development Cell" height="46" />
</div>

**Engineering Workspace, Project Management & Recruitment Platform**

*Software Development Cell (SDC) · Nucleus Cell · RBCET · RBMI Group of Institutions*

</div>

---

## About the Project

**Collaborators** is a full-stack platform designed and built by the **Software Development Cell (SDC)** at **RBCET**, operating under **Nucleus Cell** and **RBMI Group of Institutions**.

It solves the day-to-day challenge of running student engineering teams by bringing **project management, team coordination, task reviews, protected documentation, performance analytics, and recruitment** into one structured workspace.

```text
RBMI Group of Institutions  →  RBCET  →  Nucleus Cell  →  Software Development Cell (SDC)
```

---

## How It Works

### 1. Public Showcase
- Visitors can explore the institutional hierarchy, leadership, founding team, active/inactive **Members Directory**, and **Completed Projects**.
- Developers can display both **GitHub** and **LinkedIn** profiles; Mentors display **LinkedIn** profiles.
- Completed project cards showcase the project summary, team name, mentor, team leader, developers (with clickable links straight to member cards), and a live deployment preview when available. Source repositories remain private.

### 2. Recruitment & Assessment Flow
- When a recruitment drive is open, candidates can apply directly through the compact **resume-first application form**.
- Upon submission, an ATS-friendly **SDC Application Resume PDF** is generated automatically so candidates can carry both their original resume and the formatted SDC copy.
- Shortlisted candidates receive access passkeys for the **desktop-only Exam Portal**, featuring camera checks, fullscreen enforcement, and real-time face presence monitoring.
- Selected candidates move cleanly through evaluation, merit lists, final selection, and onboarding into active squads.

### 3. Internal Workspace Workflow
Once onboarded, users sign in to a role-specific dashboard:

| Role | What They Do |
|------|--------------|
| **Admin** | Manages members (invite, activate/suspend, permanent removal), creates teams & projects, oversees recruitment drives, monitors organization analytics, and manages platform notices |
| **Mentor** | Supervises assigned squads, reviews pull request submissions, verifies completed deliverables, tracks milestone progress, and accesses team project documentation |
| **Developer** | Views assigned tasks, submits pull request links, collaborates inside project squads, uploads/reads scoped project documentation, tracks personal progress, and updates profile photo & links |

---

## Core Modules

- **Role-Based Dashboards** — Focused workspaces tailored for Admins, Mentors, and Developers
- **Project Management** — End-to-end project lifecycle tracking, milestones, team assignments, and progress visualization
- **Tasks & Code Reviews** — Task assignment, priority/status filtering, PR submission workflow, and mentor verification
- **Teams & Squads** — Structured team creation with assigned mentor, team leader, and developers, plus team change requests
- **Protected Documentation** — Scoped project documentation stored efficiently in Markdown with formatted PDF downloads
- **Analytics & Leaderboard** — Organization-wide velocity metrics, completion ratios, and contributor rankings
- **Notices & Live Notifications** — Announcements board and real-time workspace notifications (all backed by live data)
- **Settings & Profile Management** — GitHub avatar sync (recommended), compressed profile image upload, bio & social links, password management, and active device tracking
- **Adaptive Theme System** — Warm off-white light mode and monochrome black/gray dark mode with matching logos; public pages remain consistently clean and light

---

## Tech Stack

### Frontend
- **React 19** with **TypeScript**
- **Vite 6** for fast development and optimized production builds
- **Tailwind CSS** for responsive, mobile-first styling
- **TanStack React Query** for server-state caching and synchronization
- **Zustand** for lightweight client-side state management
- **Lucide Icons** for crisp vector iconography
- **MediaPipe Tasks Vision** for client-side face presence detection during exams

### Backend
- **Node.js** & **Express 5** with **TypeScript**
- **Prisma ORM** for type-safe database access
- **Zod** for request schema validation
- **Helmet** & **Pino** for security headers and structured logging

### Data, Infrastructure & Services
- **PostgreSQL** (managed cloud database)
- **Cloud Object Storage** for scoped private documents and public profile/brand media
- **Serverless Redis** for fast caching, distributed session persistence, and rate limiting
- **Transactional Email Service** for member onboarding and account notifications
- **Cloud Edge Hosting** for separate frontend and backend deployments

---

## Repository Structure

```text
Collaborators/
├── apps/
│   ├── api/                 # Backend API service (Express + TypeScript + Prisma)
│   │   ├── prisma/          # Database schema definition
│   │   └── src/
│   │       ├── common/      # Shared auth, roles, and middleware
│   │       ├── config/      # App configuration and logging
│   │       ├── infrastructure/  # Database, caching, and email adapters
│   │       └── modules/     # Domain modules (users, teams, projects, tasks, recruitment, assessments, notifications)
│   ├── web/                 # Frontend web application (React + TypeScript + Vite)
│   │   ├── public/          # Static logos and organization assets
│   │   └── src/
│   │       ├── app/         # Routing, guards, and global providers
│   │       ├── components/  # Reusable UI primitives, layout shell, and shared widgets
│   │       ├── features/    # Feature modules (landing, auth, dashboards, projects, tasks, teams, recruitment, exam portal, settings)
│   │       └── stores/      # Client state stores
│   └── assets/              # Source brand graphics
└── README.md
```

---

## Local Development

### Prerequisites
- **Node.js** 20+
- **npm** 10+

### Setup

```bash
# 1. Start the backend service
cd apps/api
npm install
npx prisma generate
npm run dev

# 2. Start the frontend application (in a new terminal)
cd apps/web
npm install
npm run dev
```

*(Configure your own local environment files for both `apps/api` and `apps/web` before starting.)*

### Build & Type-Check

```bash
# Backend
cd apps/api && npx tsc --noEmit && npm run build

# Frontend
cd apps/web && npx tsc -b && npm run build
```

---

<div align="center">

Built by the **Software Development Cell (SDC)** · RBCET · RBMI Group of Institutions

</div>
