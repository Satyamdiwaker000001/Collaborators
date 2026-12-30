import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FolderLock,
  Layers,
  Menu,
  ShieldCheck,
  Target,
  Users2,
  X,
} from 'lucide-react';
import { BrandMark } from '@/components/shared/BrandMark';
import { usePublicOpenDrives, usePublicPortalStatus } from './hooks/usePublicRecruitment';
import { ApplicationModal } from './components/ApplicationModal';
import type { PublicRecruitmentDrive } from '@/services/api/publicRecruitmentService';

const NAV_ITEMS = [
  { id: 'ecosystem', label: 'Ecosystem' },
  { id: 'systems', label: 'Systems' },
  { id: 'admissions', label: 'Admissions' },
  { id: 'drives', label: 'Open Drives' },
] as const;

const ORGANIZATIONS = [
  {
    code: 'RBMI',
    name: 'RBMI Group of Institutions',
    tier: 'Parent Group',
    summary:
      'Institutional umbrella governing academic programs, research standards, and industry partnerships.',
  },
  {
    code: 'RBCET',
    name: 'RBCET',
    tier: 'Engineering Institute',
    summary:
      'Academic campus housing computer science laboratories, faculty mentorship, and student engineering initiatives.',
  },
  {
    code: 'NC',
    name: 'Nucleus Cell',
    tier: 'Parent Technical Cell',
    summary:
      'Central technical society coordinating specialized engineering cells, technical reviews, and campus-wide drives.',
  },
  {
    code: 'SDC',
    name: 'Software Development Cell',
    tier: 'Core Engineering Cell',
    summary:
      'Production software unit behind Collaborators — building institutional systems through mentored student squads.',
  },
] as const;

const SYSTEM_MODULES = [
  {
    title: 'Team-Scoped Workspaces',
    tag: 'Governance',
    pill: 'bg-[#dbeafe] text-[#1d4ed8]',
    icon: Users2,
    detail:
      'Projects, milestones, tasks, and submissions stay isolated to assigned squad members, their mentor, and administrators.',
  },
  {
    title: 'Encrypted Document Vault',
    tag: 'Security',
    pill: 'bg-[#ede9fe] text-[#6d28d9]',
    icon: FolderLock,
    detail:
      'Project specs are converted to structured Markdown, encrypted at rest, and served as formatted PDFs with permission checks.',
  },
  {
    title: 'Live Progress Tracker',
    tag: 'Reporting',
    pill: 'bg-[#ecfccb] text-[#3f6212]',
    icon: Target,
    detail:
      'Track verified goal completion across every active squad without exposing private task records or internal documents.',
  },
  {
    title: 'Proctored Assessment Portal',
    tag: 'Admissions',
    pill: 'bg-[#fef3c7] text-[#b45309]',
    icon: ClipboardCheck,
    detail:
      'Passkey-gated technical examinations run in an isolated environment with structured rubric scoring before merit ranking.',
  },
] as const;

const ADMISSION_STAGES = [
  {
    num: '01',
    title: 'Application & Screening',
    desc: 'Applicants submit profiles and resumes to open drives. Mentors screen qualifications and publish the shortlist.',
    meta: 'Resume + Skill Profile',
  },
  {
    num: '02',
    title: 'Proctored Examination',
    desc: 'Shortlisted candidates receive unique passkeys to attempt timed technical assessments inside the Exam Portal.',
    meta: 'Passkey Assessment',
  },
  {
    num: '03',
    title: 'Rubric Interview',
    desc: 'Mentors and panel reviewers evaluate problem solving, system thinking, and collaborative readiness.',
    meta: 'Structured Evaluation',
  },
  {
    num: '04',
    title: 'Squad Onboarding',
    desc: 'Selected developers receive verified workspace accounts, join their squad, and ship under mentor sign-off.',
    meta: 'Active Squad Member',
  },
] as const;

function TickBar({ dark = false, count = 24 }: { dark?: boolean; count?: number }) {
  return (
    <div className="flex items-end gap-[3px] h-5 opacity-70" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className={`w-[2px] rounded-full ${dark ? 'bg-[#111111]/45' : 'bg-white/80'}`}
          style={{ height: `${i % 4 === 0 ? 100 : 42 + ((i * 17) % 42)}%` }}
        />
      ))}
    </div>
  );
}

export const LandingPage: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedDrive, setSelectedDrive] = useState<PublicRecruitmentDrive | null>(null);

  const { data: drivesResponse, isLoading: isLoadingDrives } = usePublicOpenDrives();
  const { data: portalStatus } = usePublicPortalStatus();

  const drives: PublicRecruitmentDrive[] = Array.isArray(drivesResponse)
    ? drivesResponse
    : Array.isArray((drivesResponse as any)?.data)
      ? (drivesResponse as any).data
      : [];

  const hasLiveDrive =
    portalStatus?.hasLiveDrive ??
    drives.some((d) => d.canApply !== false && d.phase !== 'ASSESSMENT');

  const hasScheduledExam =
    portalStatus?.hasScheduledExam ||
    drives.some((d) => d.phase === 'ASSESSMENT' || d.hasScheduledExam);

  return (
    <div className="min-h-dvh w-full bg-[#f2f2f0] text-[#111111] antialiased flex flex-col">
      {/* Sticky Atrium Navigation */}
      <header className="sticky top-0 z-40 w-full bg-[#f2f2f0]/85 backdrop-blur-md border-b border-black/[0.05]">
        <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex shrink-0">
            <BrandMark size="md" subtitle="by SDC · RBCET" />
          </Link>

          <nav className="hidden md:flex items-center gap-1 rounded-full bg-white border border-black/[0.05] p-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="rounded-full px-3.5 py-1.5 text-xs font-medium text-[#6b6b66] hover:text-[#111111] hover:bg-[#f2f2f0] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <Link
              to="/exam-portal"
              className="inline-flex h-9 items-center rounded-full border border-black/[0.08] bg-white px-4 text-xs font-medium text-[#111111] hover:bg-[#fafaf8] transition-colors"
            >
              Exam Portal
            </Link>
            <Link
              to="/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#111111] px-4 text-xs font-medium text-white hover:bg-[#27272a] transition-colors"
            >
              Sign in
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#111111] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-black/[0.05] bg-white px-5 py-4 space-y-2">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-full px-4 py-2 text-sm font-medium text-[#111111] hover:bg-[#f2f2f0]"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-2 flex flex-col gap-2 border-t border-black/[0.05]">
              <Link
                to="/exam-portal"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-10 items-center justify-center rounded-full border border-black/[0.1] bg-white text-xs font-medium text-[#111111]"
              >
                Exam Portal
              </Link>
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#111111] text-xs font-medium text-white"
              >
                Sign in
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero — Asymmetric Atrium Bento */}
        <section className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 pt-12 sm:pt-16 pb-14 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-white border border-black/[0.06] px-3.5 py-1.5 text-[11px] font-medium text-[#6b6b66] shadow-[0_1px_4px_rgba(17,17,17,0.03)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#49b65b]" />
                Software Development Cell · RBCET
              </span>

              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-normal tracking-[-0.038em] leading-[1.06] text-[#111111]">
                Built for squads that ship with clarity.
              </h1>

              <p className="text-base sm:text-lg text-[#6b6b66] leading-relaxed max-w-xl">
                Collaborators brings recruitment, team governance, PR-link verification, encrypted
                documentation, and live progress tracking into one calm workspace.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Link
                  to="/login"
                  className="inline-flex h-12 items-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-medium text-white hover:bg-[#27272a] transition-all shadow-[0_8px_24px_-8px_rgba(17,17,17,0.45)]"
                >
                  Open workspace
                  <ArrowRight className="w-4 h-4" />
                </Link>

                {hasLiveDrive ? (
                  <a
                    href="#drives"
                    className="inline-flex h-12 items-center gap-2 rounded-full border border-black/[0.1] bg-white px-6 text-sm font-medium text-[#111111] hover:bg-[#fafaf8] transition-colors"
                  >
                    Open Drives ({isLoadingDrives ? '—' : drives.length})
                  </a>
                ) : (
                  <Link
                    to="/exam-portal"
                    className="inline-flex h-12 items-center gap-2 rounded-full border border-black/[0.1] bg-white px-6 text-sm font-medium text-[#111111] hover:bg-[#fafaf8] transition-colors"
                  >
                    Exam Portal
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-[#6b6b66]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#3f6212]" />
                  Role-scoped access
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#3f6212]" />
                  Mentor-verified PRs
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#3f6212]" />
                  Encrypted docs vault
                </span>
              </div>
            </div>

            {/* Right: Tactile Atrium Bento Preview */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              <div className="col-span-2 atrium-grad-green rounded-[28px] p-6 text-[#111111] flex flex-col justify-between min-h-[188px]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#111111]/75">Squad Rhythm</span>
                  <span className="inline-flex items-center rounded-full bg-white/75 px-2.5 py-0.5 text-[10px] font-medium text-[#3f6212]">
                    Live Tracker
                  </span>
                </div>
                <div className="space-y-3">
                  <p className="atrium-dot-num text-5xl font-bold leading-none">100%</p>
                  <div className="flex items-end justify-between gap-3">
                    <p className="text-xs text-[#111111]/75">Verified deliverables</p>
                    <TickBar dark count={18} />
                  </div>
                </div>
              </div>

              <div className="atrium-grad-orange rounded-[26px] p-5 text-white flex flex-col justify-between min-h-[156px]">
                <span className="text-xs font-medium text-white/85">Admissions</span>
                <div>
                  <p className="atrium-dot-num text-3xl font-bold leading-none">
                    {hasScheduledExam ? 'OPEN' : 'READY'}
                  </p>
                  <p className="text-[11px] text-white/80 mt-2">Passkey exam portal</p>
                </div>
              </div>

              <div className="rounded-[26px] border border-black/[0.05] bg-white p-5 flex flex-col justify-between min-h-[156px]">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ede9fe] text-[#6d28d9]">
                  <FolderLock className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-lg font-medium tracking-[-0.02em] text-[#111111]">
                    Docs Vault
                  </p>
                  <p className="text-[11px] text-[#6b6b66] mt-0.5">
                    AES encrypted · PDF export
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Institutional Ecosystem */}
        <section id="ecosystem" className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-12 sm:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center rounded-full bg-white border border-black/[0.06] px-3 py-1 text-[11px] font-medium text-[#6b6b66]">
                Ecosystem
              </span>
              <h2 className="text-3xl font-normal tracking-[-0.03em] text-[#111111] mt-3">
                Institutional lineage
              </h2>
            </div>
            <p className="text-sm text-[#6b6b66] max-w-sm">
              Structured under RBMI and Nucleus Cell to run real student engineering squads.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ORGANIZATIONS.map((org) => (
              <article
                key={org.code}
                className="rounded-3xl border border-black/[0.05] bg-white p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center rounded-full bg-[#f2f2f0] px-3 py-1 font-mono text-[11px] font-medium text-[#111111]">
                      {org.code}
                    </span>
                    <span className="text-[10px] font-medium text-[#8c8c85]">{org.tier}</span>
                  </div>
                  <h3 className="text-base font-medium tracking-[-0.02em] text-[#111111]">
                    {org.name}
                  </h3>
                </div>
                <p className="text-xs text-[#6b6b66] leading-relaxed">{org.summary}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Systems Modules */}
        <section id="systems" className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-12 sm:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center rounded-full bg-white border border-black/[0.06] px-3 py-1 text-[11px] font-medium text-[#6b6b66]">
                Platform Architecture
              </span>
              <h2 className="text-3xl font-normal tracking-[-0.03em] text-[#111111] mt-3">
                Four focused systems
              </h2>
            </div>
            <p className="text-sm text-[#6b6b66] max-w-sm">
              Clear boundaries between Admins, Mentors, Team Leads, and Developers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SYSTEM_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <article
                  key={mod.title}
                  className="rounded-3xl border border-black/[0.05] bg-white p-7 space-y-4 hover:border-black/[0.12] transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-full ${mod.pill}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="inline-flex items-center rounded-full bg-[#f2f2f0] px-3 py-1 text-[11px] font-medium text-[#6b6b66]">
                      {mod.tag}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-lg font-medium tracking-[-0.02em] text-[#111111]">
                      {mod.title}
                    </h3>
                    <p className="text-sm text-[#6b6b66] leading-relaxed">{mod.detail}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Admissions Pipeline */}
        <section id="admissions" className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-12 sm:py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center rounded-full bg-white border border-black/[0.06] px-3 py-1 text-[11px] font-medium text-[#6b6b66]">
                Admissions
              </span>
              <h2 className="text-3xl font-normal tracking-[-0.03em] text-[#111111] mt-3">
                From application to active squad
              </h2>
            </div>
            <Link
              to="/exam-portal"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-5 text-xs font-medium text-[#111111] hover:bg-[#fafaf8] transition-colors self-start sm:self-auto"
            >
              Launch Exam Portal
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ADMISSION_STAGES.map((stage) => (
              <article
                key={stage.num}
                className="rounded-3xl border border-black/[0.05] bg-white p-6 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3">
                  <span className="atrium-dot-num text-xl font-bold text-[#111111]/40">
                    {stage.num}
                  </span>
                  <h3 className="text-base font-medium tracking-[-0.02em] text-[#111111]">
                    {stage.title}
                  </h3>
                  <p className="text-xs text-[#6b6b66] leading-relaxed">{stage.desc}</p>
                </div>
                <span className="inline-flex self-start items-center rounded-full bg-[#f2f2f0] px-3 py-1 text-[11px] font-medium text-[#6b6b66]">
                  {stage.meta}
                </span>
              </article>
            ))}
          </div>
        </section>

        {/* Open Recruitment Drives (Live API) */}
        <section id="drives" className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-12 sm:py-16">
          <div className="rounded-[36px] border border-black/[0.05] bg-white p-7 sm:p-10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ecfccb] text-[#3f6212] px-3 py-1 text-[11px] font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#49b65b]" />
                  Live Recruitment
                </span>
                <h2 className="text-3xl font-normal tracking-[-0.03em] text-[#111111] mt-3">
                  Open Drives
                </h2>
              </div>
              <Link
                to="/exam-portal"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/[0.1] bg-[#f7f7f5] px-5 text-xs font-medium text-[#111111] hover:bg-[#f2f2f0] transition-colors self-start sm:self-auto"
              >
                Have a passkey? Enter Exam Portal
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isLoadingDrives ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-40 rounded-3xl bg-[#f2f2f0] animate-pulse"
                  />
                ))}
              </div>
            ) : drives.length === 0 ? (
              <div className="rounded-3xl bg-[#f7f7f5] border border-black/[0.04] p-8 text-center space-y-2">
                <p className="text-sm font-medium text-[#111111]">
                  No recruitment drives are open right now
                </p>
                <p className="text-xs text-[#6b6b66]">
                  Check back when the next cohort opens, or sign in if you already have an account.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {drives.map((drive) => {
                  const canApply = drive.canApply !== false && drive.phase !== 'ASSESSMENT';
                  const isAssessment = drive.phase === 'ASSESSMENT' || drive.hasScheduledExam;

                  return (
                    <article
                      key={drive.id}
                      className="rounded-3xl border border-black/[0.06] bg-[#f7f7f5] p-6 flex flex-col justify-between gap-5"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center rounded-full px-3 py-0.5 text-[10px] font-medium ${
                              canApply
                                ? 'bg-[#ecfccb] text-[#3f6212]'
                                : 'bg-[#fef3c7] text-[#b45309]'
                            }`}
                          >
                            {canApply ? 'Applications Open' : 'Assessment Phase'}
                          </span>
                          {drive.closes_at && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[#6b6b66]">
                              <Calendar className="w-3.5 h-3.5" />
                              Closes {new Date(drive.closes_at).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg font-medium tracking-[-0.02em] text-[#111111]">
                          {drive.name}
                        </h3>
                        {drive.description && (
                          <p className="text-xs text-[#6b6b66] leading-relaxed line-clamp-2">
                            {drive.description}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {canApply && (
                          <button
                            type="button"
                            onClick={() => setSelectedDrive(drive)}
                            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#111111] px-5 text-xs font-medium text-white hover:bg-[#27272a] transition-colors cursor-pointer"
                          >
                            Apply now
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {isAssessment && (
                          <Link
                            to="/exam-portal"
                            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-5 text-xs font-medium text-[#111111] hover:bg-[#fafaf8] transition-colors"
                          >
                            Exam Portal
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Clean Atrium Footer */}
      <footer className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 pt-4 pb-10">
        <div className="rounded-[32px] border border-black/[0.05] bg-white px-7 py-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <BrandMark size="sm" subtitle="Software Development Cell · RBCET" />
            <p className="text-xs text-[#8c8c85]">
              © 2026 Collaborators. Built by student squads under Nucleus Cell.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#6b6b66]">
            <a href="#ecosystem" className="rounded-full px-3 py-1.5 hover:bg-[#f2f2f0] hover:text-[#111111]">
              Ecosystem
            </a>
            <a href="#systems" className="rounded-full px-3 py-1.5 hover:bg-[#f2f2f0] hover:text-[#111111]">
              Systems
            </a>
            <a href="#drives" className="rounded-full px-3 py-1.5 hover:bg-[#f2f2f0] hover:text-[#111111]">
              Open Drives
            </a>
            <Link to="/exam-portal" className="rounded-full px-3 py-1.5 hover:bg-[#f2f2f0] hover:text-[#111111]">
              Exam Portal
            </Link>
            <Link to="/login" className="rounded-full bg-[#111111] px-4 py-1.5 text-white hover:bg-[#27272a]">
              Sign in
            </Link>
          </div>
        </div>
      </footer>

      <ApplicationModal
        drive={selectedDrive}
        isOpen={Boolean(selectedDrive)}
        onClose={() => setSelectedDrive(null)}
      />
    </div>
  );
};

export default LandingPage;
