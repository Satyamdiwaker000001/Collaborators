# Unified Team & Assessment Management Platform

**An integrated platform for organizational collaboration, project governance, performance intelligence, interview operations, and secure technical assessments.**

![Project Status](https://img.shields.io/badge/Project-Planning-orange)
![Architecture](https://img.shields.io/badge/Architecture-Modular%20Monolith-blue)
![Frontend](https://img.shields.io/badge/Frontend-React%20%7C%20TypeScript-149ECA)
![Backend](https://img.shields.io/badge/Backend-Node.js%20%7C%20Express-43853D)
![Database](https://img.shields.io/badge/Database-PostgreSQL-336791)
![ORM](https://img.shields.io/badge/ORM-Prisma-2D3748)

---

## 01. Project Overview

The **Unified Team & Assessment Management Platform** is a proposed full-stack enterprise application designed to consolidate organizational workflows into a centralized, permission-controlled system.

It addresses the operational fragmentation that occurs when team administration, project execution, task tracking, developer evaluation, technical interviews, online examinations, and performance reporting are managed through disconnected tools.

The platform establishes a common operational environment in which organizational responsibilities, project activities, assessment workflows, and performance records are connected through a consistent data model and authorization framework.

The system is designed around four primary engineering objectives:

- **Operational Governance:** Centralized administration of users, teams, projects, assignments, and organizational workflows.
- **Performance Intelligence:** Traceable developer, mentor, team, and project performance records.
- **Assessment Integrity:** Configurable examinations, transparent proctoring, controlled evaluation, and auditable results.
- **Data and Access Security:** Resource-level authorization, historical data preservation, secure document handling, and defensive infrastructure controls.

The initial implementation follows a modular monolith architecture, with clearly defined boundaries between business domains and independently managed infrastructure integrations.

---

## 02. Recruitment & Assessment Pipeline Flow

Candidates progress strictly from stage to stage (Kanban-style data transfer — once a candidate advances, they leave the previous stage):

```mermaid
flowchart LR
    A["1. Applications<br/>(SUBMITTED / UNDER_REVIEW)"] --> B["2. Screening & Shortlist<br/>(SHORTLISTED)"]
    B --> C["3. Assessment & Exam Portal<br/>(Bulk Passkey + Proctored Exam)"]
    C --> D["4. Evaluation & Interview<br/>(Marksheet + Admin Interview Marks)"]
    D --> E["5. Merit List<br/>(Combined Ranking)"]
    E --> F["6. Final Selection<br/>(Recruit & Provision)"]
    F --> G["7. Members Directory<br/>(Developer Account Active)"]
```

| Stage | Purpose & Rules |
| :--- | :--- |
| **1. Applications** | Shows only intake-stage candidates (`SUBMITTED`, `UNDER_REVIEW`). Once shortlisted or moved, they are removed from this view and transferred to the next stage. |
| **2. Screening & Shortlist** | Admin/Mentor reviews resumes & ATS scores. Closed/ended drives are automatically hidden from active dropdowns. |
| **3. Assessment (Exam Portal)** | Admin bulk-generates passkeys for all shortlisted candidates and downloads **Excel (`.xlsx`) / CSV**. Non-members can take assessments across any active drives; existing members & ended drives are blocked. |
| **4. Evaluation & Interview** | **Happens before Merit List.** Admin views the candidate's **Assessment Marksheet**, schedules the **Interview**, and enters **Interview Marks (0–100)**, recommendation, and notes. |
| **5. Merit List** | Ranks candidates using combined **Assessment + Interview** performance. |
| **6. Final Selection & Members** | Provisioning final selected candidates creates their **Developer** account (`public_users`) and immediately displays them in the **Members** section. |

## 02. Core Functional Domains

The platform is organized into the following business domains.

### 2.1 Identity and Access Management

Responsible for user identity, authentication, account lifecycle, and authorization.

- Authentication and session management.
- User profiles and account lifecycle management.
- Role-based access control (RBAC).
- Permission-based authorization.
- Privileged account protection and MFA.
- Account activation, suspension, and deactivation.
- Administrative audit trails.

### 2.2 Organization and Team Management

Provides organizational structure and team supervision.

- Team creation and administration.
- Mentor and team-leader assignments.
- Developer membership management.
- Historical membership and assignment records.
- Team activity and operational reporting.
- Team composition and performance history.

### 2.3 Project and Work Management

Manages project execution and task-level operations.

- Multiple projects per team.
- Project objectives, scope, and milestones.
- Project membership and responsibilities.
- Task and subtask management.
- Assignment, priority, and deadline management.
- Task submissions and review workflows.
- Project and task lifecycle history.

### 2.4 Collaboration and Feedback

Provides communication and structured review mechanisms.

- Team discussions and channels.
- Project and task conversations.
- Comments and user mentions.
- Mentor and peer feedback.
- Review, approval, and rejection workflows.
- Activity tracking and collaboration history.

### 2.5 Interview Management

Manages external candidate workflows and interview operations.

- Candidate registration and profiles.
- Resume and supporting document management.
- Interview scheduling and round management.
- Interviewer assignments.
- Structured interview scorecards.
- Interview feedback and evaluation.
- Selection, rejection, and candidate history.

### 2.6 Assessment Management

Provides configurable technical assessment authoring and administration.

- Assessment creation and versioning.
- Section and question configuration.
- Difficulty and marking configuration.
- Negative and partial marking.
- Section-wise time limits and weightage.
- Question and option randomization.
- Candidate assignment.
- Examiner-defined qualification policies.

**Supported question categories**

| Category             | Description                         |
| -------------------- | ----------------------------------- |
| Single-choice MCQ    | One correct option                  |
| Multiple-select MCQ  | Multiple correct options            |
| Output prediction    | Predict program execution output    |
| Debugging            | Identify and correct logical errors |
| Error identification | Detect programming or syntax errors |
| Code completion      | Complete missing code segments      |
| Code analysis        | Analyze supplied code               |
| Scenario-based       | Evaluate technical decision-making  |
| Subjective           | Written technical responses         |

The initial release focuses on assessment-based evaluation. An online coding editor, compiler, and automated code execution engine are outside the initial implementation scope.

### 2.7 Examination and Proctoring

Provides examination execution and configurable monitoring capabilities.

- Candidate examination interface.
- Server-authoritative examination timers.
- Fullscreen and browser focus-event monitoring.
- Camera permission and availability monitoring.
- Face visibility and positioning guidance.
- Screen-sharing status monitoring.
- Examiner monitoring dashboard.
- Configurable live candidate camera feeds.
- Examination pause, resume, extension, and termination.
- Assessment-, section-, and question-level monitoring policies.
- Proctoring event history and examiner interventions.

**Privacy and integrity requirements**

Camera and screen-sharing permissions must be explicitly requested and visibly indicated to candidates. Monitoring events are recorded for review and must not independently be treated as conclusive evidence of misconduct.

For high-stakes examinations, Safe Exam Browser may be integrated as an additional controlled examination environment. Browser-based monitoring alone cannot guarantee prevention of every form of cheating.

### 2.8 Evaluation and Result Management

Implements controlled assessment evaluation and qualification workflows.

- Automatic evaluation of objectively answerable questions.
- Negative and partial marking.
- Section-wise score calculation.
- Manual evaluation of subjective responses.
- Examiner-defined qualification criteria.
- Provisional result generation.
- Authorized result review and approval.
- Controlled result publication.
- Versioned evaluation and qualification snapshots.

Published results must remain reproducible against the assessment configuration and marking rules used during the original evaluation.

### 2.9 Document Management

Centralizes document metadata, ownership, authorization, and storage references.

Supported document categories include:

- Profile images.
- Candidate resumes.
- Project documentation.
- Task submissions.
- Team documents.
- Interview attachments.
- Assessment resources.
- Generated reports.

Planned formats include PDF, JPG, PNG, WEBP, CSV, XLSX, DOCX, and selected archive formats.

Binary content will be stored in private object storage. PostgreSQL will maintain document metadata, ownership, and relational associations.

### 2.10 Performance Intelligence and Analytics

Maintains historical and analytical views of organizational performance.

- Developer performance history.
- Mentor and mentorship history.
- Project contribution records.
- Team performance history.
- Task delivery and completion analytics.
- Quality and review metrics.
- Timeliness and collaboration indicators.
- Historical performance visualizations.
- Individual, project, and team leaderboards.
- Configurable reporting periods.

Performance calculations will use versioned scoring configurations. Rankings will consider quality, contribution, and delivery rather than relying exclusively on task counts.

### 2.11 Notifications and Auditability

- Task and project notifications.
- Assignment and deadline reminders.
- Feedback and review notifications.
- Interview and examination notifications.
- Security-related notifications.
- Administrative activity records.
- Auditable history of privileged operations.

---

## 03. Identity and Authorization Model

The platform uses **Role-Based Access Control (RBAC)** combined with resource-level authorization.

| Principal          | Authorization Scope                             |
| ------------------ | ----------------------------------------------- |
| Super Admin        | Complete platform administration                |
| Admin              | Organization-wide administration and visibility |
| Mentor             | Assigned teams and developers                   |
| Team Leader        | Assigned team operations                        |
| Developer          | Own projects, tasks, feedback, and performance  |
| External Candidate | Own interview and examination resources         |

### Access Control Principles

1. Permissions are enforced by backend authorization policies.
2. Role membership alone does not grant unrestricted resource access.
3. Mentor visibility is restricted to assigned teams and developers.
4. Developer performance history is accessible to the developer and authorized supervisors.
5. Organization-wide administrative visibility is restricted to authorized administrators.
6. External candidates remain separate from internal organizational roles.
7. Sensitive operations generate auditable records.

The frontend may adapt its interface to the user's permissions, but backend enforcement remains authoritative.

---

## 04. Technology Architecture

The following technologies constitute the selected implementation stack. They describe the intended architecture, not currently installed or deployed components.

### Frontend

| Technology     | Architectural Responsibility          |
| -------------- | ------------------------------------- |
| React          | Component-based application interface |
| Vite           | Development server and build tooling  |
| TypeScript     | Static type checking                  |
| Tailwind CSS   | Utility-first styling                 |
| React Router   | Application routing                   |
| TanStack Query | Server-state management               |
| Zod            | Runtime data validation               |

### Backend

| Technology    | Architectural Responsibility          |
| ------------- | ------------------------------------- |
| Node.js       | Server-side JavaScript runtime        |
| Express.js    | HTTP application framework            |
| TypeScript    | Backend language and type system      |
| Prisma ORM    | Relational data access and migrations |
| Supabase Auth | Identity and authentication           |
| Zod           | Request and payload validation        |
| Redis         | Distributed rate limiting and caching |
| Socket.IO     | Realtime application events           |
| LiveKit       | Realtime audio/video infrastructure   |

### Data and Storage

| Technology       | Architectural Responsibility                   |
| ---------------- | ---------------------------------------------- |
| PostgreSQL       | Primary relational database                    |
| Supabase         | Managed PostgreSQL and authentication services |
| Prisma           | Database modeling and migration management     |
| Supabase Storage | Private object storage                         |

### Media and Document Processing

| Technology | Architectural Responsibility               |
| ---------- | ------------------------------------------ |
| WebRTC     | Realtime media transport                   |
| LiveKit    | Media session and streaming infrastructure |
| MediaPipe  | Face landmark and positioning guidance     |
| Sharp      | Image processing                           |
| ExcelJS    | Spreadsheet generation                     |
| PDFKit     | PDF generation                             |
| docx       | Word document generation                   |

### Engineering and Infrastructure

| Technology     | Architectural Responsibility            |
| -------------- | --------------------------------------- |
| Git            | Version control                         |
| GitHub         | Repository and collaboration management |
| Docker         | Application containerization            |
| GitHub Actions | CI/CD automation                        |
| Vitest         | Unit and application testing            |
| Supertest      | HTTP integration testing                |
| ESLint         | Static code quality checks              |
| Prettier       | Code formatting                         |
| Cloudflare     | Edge security, WAF, and DDoS filtering  |

---

## 05. System Architecture

### Architectural Style: Modular Monolith

The initial backend will use a modular monolith rather than prematurely introducing distributed microservices.

Business domains will be implemented as independently organized modules within a single backend application.

This provides:

- Explicit domain boundaries.
- Centralized transaction management.
- Lower operational complexity.
- Easier local development and debugging.
- Consistent authorization enforcement.
- A controlled path toward future service extraction.

Media streaming is handled through LiveKit rather than the application REST API. Future code execution capabilities, if introduced, must operate in an isolated execution environment.

### High-Level System Context

```mermaid
flowchart TB
    USERS[Platform Users and Candidates]

    USERS --> WEB[React Web Application]

    WEB --> EDGE[Cloudflare Edge Layer]
    EDGE --> API[Express REST API]

    API --> IAM[Authentication and Authorization]
    IAM --> DOMAIN[Business Domain Modules]

    DOMAIN --> ORM[Prisma ORM]
    ORM --> DB[(PostgreSQL)]

    DOMAIN --> CACHE[(Redis)]
    DOMAIN --> STORAGE[Private Object Storage]
    DOMAIN --> EVENTS[Socket.IO]
    DOMAIN --> QUEUE[Background Job Processing]

    WEB --> MEDIA[LiveKit / WebRTC]
    MEDIA --> PARTICIPANTS[Authorized Exam Participants]
```

### Domain Boundaries

The backend will be organized around the following business modules:

```text
Identity
Organization
Teams
Projects
Tasks
Collaboration
Feedback
Interviews
Assessments
Examinations
Proctoring
Evaluations
Documents
Performance
Reports
Notifications
Audit
```

Each module will maintain clear responsibilities for routing, validation, business logic, and data persistence.

---

## 06. Security and Data Protection

Security is an architectural requirement, not a feature added at the end of development.

The platform will adopt defense-in-depth controls across the application, database, storage, and infrastructure layers.

### 6.1 Application Security

- Verified authentication tokens.
- RBAC and resource-level authorization.
- Runtime input validation.
- Secure session and token handling.
- Distributed, endpoint-specific rate limiting.
- Request-size and execution-time restrictions.
- Strict CORS configuration.
- Security headers and appropriate CSP.
- CSRF protection where cookie-based authentication requires it.
- Secure error handling and structured logging.

### 6.2 Database Security

- Parameterized database access.
- Least-privilege database credentials.
- Restricted access to sensitive records.
- Foreign-key and relational integrity.
- Controlled database migrations.
- Appropriate PostgreSQL row-level security where applicable.
- Immutable or append-oriented audit records.

### 6.3 Infrastructure Security

- Cloudflare WAF and edge DDoS filtering.
- Redis-backed shared rate-limit counters.
- Secure secret management.
- Dependency and container vulnerability scanning.
- Application monitoring.
- Backup and recovery procedures.

### 6.4 Document Security

- Private storage buckets.
- Actual file-type and size validation.
- Randomized storage identifiers.
- Short-lived signed URLs.
- Malware scanning where configured.
- Resource-level authorization before upload and download.

**Security objective:** Minimize the attack surface, enforce least privilege, detect abnormal activity, and maintain resilience. No individual control or technology guarantees complete protection against all attacks.

---

## 07. Data Integrity and Historical Preservation

Historical data is a first-class requirement of the platform.

Operational records and historical records must be modeled separately wherever overwriting current state would destroy important information.

### Data Integrity Requirements

- Preserve previous team memberships.
- Maintain mentor and team-leader assignment history.
- Record task assignment and status transitions.
- Preserve project participation and contribution records.
- Version published assessment configurations.
- Preserve examination attempts and submitted answers.
- Snapshot answer keys and marking policies for evaluation reproducibility.
- Maintain result approval and publication history.
- Version leaderboard scoring configurations.

### Assessment Integrity

Published assessment versions must not be silently modified.

A subsequent change creates a new version, while existing candidate assignments remain associated with the version originally assigned.

Candidate-facing APIs must never expose correct answers or privileged evaluation configuration.

---

## 08. Repository Organization

The intended repository structure is:

```text
unified-team-platform/
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── README.md
│
├── backend/
│   ├── prisma/
│   ├── src/
│   ├── tests/
│   └── README.md
│
├── docs/
│   ├── requirements/
│   ├── architecture/
│   ├── database/
│   ├── api/
│   ├── security/
│   └── engineering/
│
├── infrastructure/
│
├── .gitignore
└── README.md
```

This is a target repository layout. Directories will be introduced as the corresponding implementation work begins.

---

## 09. Engineering Documentation

Technical decisions and implementation contracts will be maintained as version-controlled documentation.

| Document               | Responsibility                                     |
| ---------------------- | -------------------------------------------------- |
| PRD / SRS              | Product scope and functional requirements          |
| System Architecture    | Component boundaries and architectural decisions   |
| Database Design        | Entities, relationships, constraints, and indexing |
| ERD                    | Visual representation of relational structure      |
| RBAC Specification     | Role and permission definitions                    |
| API Specification      | Endpoint behavior and contracts                    |
| OpenAPI Specification  | Machine-readable API documentation                 |
| Backend Blueprint      | Backend structure and implementation standards     |
| Security Specification | Threats, controls, and security requirements       |
| Testing Strategy       | Verification and acceptance criteria               |

Documentation must evolve alongside implementation. Architectural changes that affect contracts, data ownership, or security boundaries must be reflected in the relevant specifications.

---

## 10. Development Roadmap

The project will be implemented incrementally, with each phase depending on the successful completion and verification of its prerequisites.

| Phase | Engineering Deliverable                   | Status   |
| ----- | ----------------------------------------- | -------- |
| 01    | Product requirements and scope definition | Prepared |
| 02    | System architecture                       | Prepared |
| 03    | Database, ERD, and API design             | Prepared |
| 04    | Repository and backend initialization     | Pending  |
| 05    | Frontend initialization                   | Pending  |
| 06    | Prisma schema and database migrations     | Pending  |
| 07    | Authentication and authorization          | Pending  |
| 08    | Organization, teams, and membership       | Pending  |
| 09    | Projects and task management              | Pending  |
| 10    | Collaboration and feedback                | Pending  |
| 11    | Interview management                      | Pending  |
| 12    | Assessment authoring and versioning       | Pending  |
| 13    | Examination and proctoring                | Pending  |
| 14    | Evaluation and result management          | Pending  |
| 15    | Document management                       | Pending  |
| 16    | Performance and analytics                 | Pending  |
| 17    | Security verification and deployment      | Pending  |

A phase is considered complete only after implementation, testing, and relevant documentation have been verified.

---

## 11. Development Environment

**Current status: Design and planning.**

The application repository and development environment have not yet been initialized.

The following prerequisites are planned:

- Node.js and npm.
- Git.
- TypeScript toolchain.
- React and Vite.
- Express.js.
- Supabase PostgreSQL project.
- Prisma CLI and Prisma Client.
- Required development and testing tools.

Installation commands and environment configuration will be documented after the initial project setup has been completed and verified.

### Configuration and Secrets

Environment-specific configuration must remain outside source control.

Examples include:

- Database connection strings.
- Supabase credentials.
- Redis connection details.
- LiveKit credentials.
- Authentication secrets.
- Storage configuration.

The repository will include example configuration files with placeholders, never actual credentials.

---

## 12. Quality and Engineering Standards

The project will follow the following standards:

**Code Quality**

- TypeScript strict mode.
- Explicit module boundaries.
- Consistent naming conventions.
- Separation of concerns.
- Centralized error handling.
- Runtime validation of external inputs.

**Database Engineering**

- Version-controlled migrations.
- Referential integrity.
- Deliberate indexing.
- Explicit transaction boundaries.
- Preservation of historical records.

**Testing**

- Unit tests for business rules.
- Integration tests for persistence and API behavior.
- Authorization tests for every protected resource.
- End-to-end tests for critical user workflows.
- Security and load testing before production deployment.

**Delivery**

- Focused commits.
- Reviewed pull requests.
- Automated quality checks.
- Environment-specific configuration.
- Documentation updates alongside implementation.

---

## 13. Current Project Status

This repository currently represents the design and engineering-planning stage.

| Component                  | Current State   |
| -------------------------- | --------------- |
| Product requirements       | Prepared        |
| System architecture        | Prepared        |
| Database design            | Prepared        |
| ERD and data relationships | Designed        |
| RBAC specification         | Prepared        |
| API specification          | Prepared        |
| Backend application        | Not initialized |
| Frontend application       | Not initialized |
| Prisma schema              | Not implemented |
| PostgreSQL database        | Not configured  |
| Authentication             | Not implemented |
| Business modules           | Not implemented |
| Automated tests            | Not implemented |
| Deployment infrastructure  | Not configured  |

**Status reporting policy:** A component will be marked implemented only after its code exists and its expected behavior has been verified.

---

## 14. Contribution and Change Management

All contributions must preserve the platform's architectural and security requirements.

- Use focused branches and meaningful commits.
- Keep changes scoped to their relevant business modules.
- Do not commit credentials or sensitive information.
- Validate database migrations before merging.
- Add tests for new business logic.
- Verify authorization behavior for new endpoints.
- Update affected API and architecture documentation.
- Avoid destructive changes to historical records.
- Document significant architectural decisions.

---

## 15. License

**License: Not yet assigned.**

No open-source license has been selected. Until an explicit license is added to the repository, reuse and redistribution permissions should not be assumed.

---

## Project Direction

The platform is being developed with an emphasis on **architectural consistency, data integrity, authorization correctness, examination transparency, and maintainable engineering practices**.

The implementation will proceed from a verified foundation rather than introducing all business modules simultaneously.

---

**Unified Team & Assessment Management Platform**  
_Engineering-first design. Controlled implementation. Auditable operations._
