import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ClipboardCheck,
  FolderLock,
  Layers,
  Menu,
  Search,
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
  { id: 'people', label: 'People' },
  { id: 'drives', label: 'Drives' },
] as const;

const ORGANIZATIONS = [
  {
    code: 'RBMI',
    name: 'RBMI Group of Institutions',
    tier: 'Parent Group',
    summary:
      'Academic group overseeing degree programs, faculty governance, and institutional initiatives.',
  },
  {
    code: 'RBCET',
    name: 'RBCET',
    tier: 'Engineering Institute',
    summary:
      'Campus housing computer science labs, faculty mentors, and student engineering teams.',
  },
  {
    code: 'NC',
    name: 'Nucleus Cell',
    tier: 'Technical Society',
    summary:
      'Central body coordinating technical cells, reviews, and campus recruitment cycles.',
  },
  {
    code: 'SDC',
    name: 'Software Development Cell',
    tier: 'Engineering Unit',
    summary:
      'Student unit maintaining Collaborators and delivering internal software with mentor oversight.',
  },
] as const;

const SYSTEM_MODULES = [
  {
    title: 'Team-scoped workspaces',
    meta: 'Governance',
    icon: Users2,
    detail:
      'Projects, milestones, and tasks are visible only to assigned team members, their mentor, and administrators.',
  },
  {
    title: 'Document storage',
    meta: 'Security',
    icon: FolderLock,
    detail:
      'Project specs are stored privately as encrypted Markdown and exported as formatted PDFs after permission checks.',
  },
  {
    title: 'Progress tracker',
    meta: 'Reporting',
    icon: Target,
    detail:
      'Shows project completion across squads based on mentor-verified tasks without exposing internal work.',
  },
  {
    title: 'Assessment portal',
    meta: 'Admissions',
    icon: ClipboardCheck,
    detail:
      'Passkey-gated technical exams run in a separate portal with rubric scoring prior to interviews.',
  },
] as const;

const ADMISSION_STAGES = [
  {
    num: '01',
    title: 'Application',
    desc: 'Submit your profile and resume to an open drive. Mentors review applications and publish the shortlist.',
    meta: 'Resume screening',
  },
  {
    num: '02',
    title: 'Written test',
    desc: 'Shortlisted applicants receive a passkey for a timed technical exam in the Exam Portal.',
    meta: 'Exam Portal',
  },
  {
    num: '03',
    title: 'Interview',
    desc: 'Mentors evaluate problem-solving fundamentals, code clarity, and team fit using a fixed rubric.',
    meta: 'Panel review',
  },
  {
    num: '04',
    title: 'Onboarding',
    desc: 'Selected developers receive workspace accounts and join an active project squad.',
    meta: 'Squad assignment',
  },
] as const;

const FOUNDERS = [
  {
    initials: 'FP',
    name: 'Dr. Faculty Patron',
    title: 'Chief Patron & Founder',
    affiliation: 'Software Development Cell, RBCET',
    term: 'Est. 2024',
    bio: 'Oversees institutional alignment, faculty mentorship, and governance across cohorts.',
  },
  {
    initials: 'LF',
    name: 'Lead Founder Name',
    title: 'Co-Founder & Lead Architect',
    affiliation: 'Platform Engineering, SDC',
    term: '2022–26',
    bio: 'Built the initial Collaborators architecture, recruitment flow, and squad delivery structure.',
  },
] as const;

const CABINET_HEADS = [
  { initials: 'TH', name: 'Technical Head', role: 'Engineering', division: 'Core Systems & APIs' },
  { initials: 'DH', name: 'Design Head', role: 'Product & UI', division: 'Interface Standards' },
  { initials: 'CH', name: 'Cloud & Security Head', role: 'Infrastructure', division: 'Deployment & Access' },
  { initials: 'OH', name: 'Operations Head', role: 'Recruitment', division: 'Assessments & Panels' },
] as const;

const MEMBER_DIVISIONS = ['All', 'Frontend', 'Backend', 'UI/UX', 'DevOps'] as const;

const CORE_MEMBERS = [
  { initials: 'M1', name: 'Member One', role: 'Core Developer', division: 'Frontend' },
  { initials: 'M2', name: 'Member Two', role: 'API Engineer', division: 'Backend' },
  { initials: 'M3', name: 'Member Three', role: 'Product Designer', division: 'UI/UX' },
  { initials: 'M4', name: 'Member Four', role: 'Site Reliability', division: 'DevOps' },
  { initials: 'M5', name: 'Member Five', role: 'React Engineer', division: 'Frontend' },
  { initials: 'M6', name: 'Member Six', role: 'Database Engineer', division: 'Backend' },
  { initials: 'M7', name: 'Member Seven', role: 'UI Engineer', division: 'UI/UX' },
  { initials: 'M8', name: 'Member Eight', role: 'CI/CD Specialist', division: 'DevOps' },
] as const;

export const LandingPage: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedDrive, setSelectedDrive] = useState<PublicRecruitmentDrive | null>(null);
  const [activeDivision, setActiveDivision] = useState<(typeof MEMBER_DIVISIONS)[number]>('All');
  const [memberQuery, setMemberQuery] = useState('');

  const { data: drivesResponse, isLoading: isLoadingDrives } = usePublicOpenDrives();
  const { data: portalStatus } = usePublicPortalStatus();

  const filteredMembers = CORE_MEMBERS.filter((m) => {
    const matchesDivision = activeDivision === 'All' || m.division === activeDivision;
    const q = memberQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.role.toLowerCase().includes(q) ||
      m.division.toLowerCase().includes(q);
    return matchesDivision && matchesQuery;
  });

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
      {/* Header */}
      <header className="sticky top-0 z-40 w-full bg-[#f2f2f0]/90 backdrop-blur-md border-b border-black/[0.06]">
        <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex shrink-0">
            <BrandMark size="md" subtitle="SDC · RBCET" />
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="rounded-full px-3.5 py-1.5 text-xs font-medium text-[#6b6b66] hover:text-[#111111] hover:bg-black/[0.04] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            <Link
              to="/exam-portal"
              className="inline-flex h-9 items-center rounded-full border border-black/[0.1] bg-white px-4 text-xs font-medium text-[#111111] hover:bg-[#fafaf8] transition-colors"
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

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-black/[0.06] bg-white px-5 py-4 space-y-1.5">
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
            <div className="pt-3 flex flex-col gap-2 border-t border-black/[0.06]">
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
        {/* Hero */}
        <section className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 pt-12 sm:pt-16 pb-12 sm:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-medium text-[#6b6b66]">
                Software Development Cell · RBCET
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-normal tracking-[-0.035em] leading-[1.06] text-[#111111]">
                Internal workspace for project squads and recruitment.
              </h1>

              <p className="text-base text-[#6b6b66] leading-relaxed max-w-2xl">
                Manage recruitment drives, team assignments, task submissions, mentor reviews, and
                project documents in one system operated under Nucleus Cell.
              </p>

              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <Link
                  to="/login"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-medium text-white hover:bg-[#27272a] transition-colors"
                >
                  Member Sign in
                  <ArrowRight className="w-4 h-4" />
                </Link>

                {hasLiveDrive ? (
                  <a
                    href="#drives"
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-black/[0.1] bg-white px-6 text-sm font-medium text-[#111111] hover:bg-[#fafaf8] transition-colors"
                  >
                    Open Drives ({isLoadingDrives ? '—' : drives.length})
                  </a>
                ) : (
                  <Link
                    to="/exam-portal"
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-black/[0.1] bg-white px-6 text-sm font-medium text-[#111111] hover:bg-[#fafaf8] transition-colors"
                  >
                    Exam Portal
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            </div>

            {/* Right: Structured Institutional Snapshot Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-black/[0.06] bg-white overflow-hidden shadow-[0_12px_36px_-20px_rgba(17,17,17,0.1)]">
                <div className="px-6 py-4 bg-[#111111] text-white flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-medium">
                    <Layers className="w-3.5 h-3.5 text-white/75" />
                    Platform overview
                  </span>
                  <span className="font-mono text-[11px] text-white/65">RBCET · SDC</span>
                </div>
                <div className="divide-y divide-black/[0.06]">
                  <div className="px-6 py-4 flex items-center justify-between gap-4">
                    <span className="text-xs text-[#6b6b66]">Institutional lineage</span>
                    <span className="text-xs font-medium text-[#111111]">RBMI · RBCET · NC · SDC</span>
                  </div>
                  <div className="px-6 py-4 flex items-center justify-between gap-4">
                    <span className="text-xs text-[#6b6b66]">Open recruitment drives</span>
                    <span className="text-xs font-medium text-[#111111] tabular-nums">
                      {isLoadingDrives ? 'Checking…' : drives.length > 0 ? `${drives.length} active` : 'None open'}
                    </span>
                  </div>
                  <div className="px-6 py-4 flex items-center justify-between gap-4">
                    <span className="text-xs text-[#6b6b66]">Assessment portal</span>
                    <span className="text-xs font-medium text-[#111111]">
                      {hasScheduledExam ? 'Exam scheduled' : 'Passkey gated'}
                    </span>
                  </div>
                  <div className="px-6 py-4 flex items-center justify-between gap-4">
                    <span className="text-xs text-[#6b6b66]">Workspace roles</span>
                    <span className="text-xs font-medium text-[#111111]">
                      Admin · Mentor · Lead · Dev
                    </span>
                  </div>
                </div>
                <div className="px-6 py-3.5 bg-[#f7f7f5] border-t border-black/[0.06] flex items-center justify-between text-[11px]">
                  <a href="#drives" className="font-medium text-[#111111] hover:underline">
                    View drives →
                  </a>
                  <Link to="/exam-portal" className="font-medium text-[#6b6b66] hover:text-[#111111]">
                    Exam portal →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Institutional Ecosystem */}
        <section id="ecosystem" className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-10 sm:py-14">
          <div className="border-t border-black/[0.08] pt-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
              <h2 className="text-2xl sm:text-3xl font-normal tracking-[-0.03em] text-[#111111]">
                Ecosystem
              </h2>
              <p className="text-xs text-[#6b6b66] max-w-sm">
                Reporting hierarchy from parent institution down to the engineering unit.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {ORGANIZATIONS.map((org) => (
                <article
                  key={org.code}
                  className="rounded-3xl border border-black/[0.05] bg-white p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono font-medium text-[#111111]">{org.code}</span>
                      <span className="text-[#8c8c85]">{org.tier}</span>
                    </div>
                    <h3 className="text-base font-medium tracking-[-0.015em] text-[#111111]">
                      {org.name}
                    </h3>
                  </div>
                  <p className="text-xs text-[#6b6b66] leading-relaxed">{org.summary}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Systems */}
        <section id="systems" className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-10 sm:py-14">
          <div className="border-t border-black/[0.08] pt-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
              <h2 className="text-2xl sm:text-3xl font-normal tracking-[-0.03em] text-[#111111]">
                Systems
              </h2>
              <p className="text-xs text-[#6b6b66] max-w-sm">
                Role permissions separate administration, mentorship, task creation, and delivery.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {SYSTEM_MODULES.map((mod, idx) => {
                const Icon = mod.icon;
                return (
                  <article
                    key={mod.title}
                    className="rounded-3xl border border-black/[0.05] bg-white p-6 sm:p-7 space-y-4 hover:border-black/[0.14] transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#f2f2f0] text-[#111111]">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="font-mono text-[11px] text-[#8c8c85] tabular-nums">
                        0{idx + 1} · {mod.meta}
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
          </div>
        </section>

        {/* Admissions */}
        <section id="admissions" className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-10 sm:py-14">
          <div className="border-t border-black/[0.08] pt-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <h2 className="text-2xl sm:text-3xl font-normal tracking-[-0.03em] text-[#111111]">
                Admissions process
              </h2>
              <Link
                to="/exam-portal"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-4 text-xs font-medium text-[#111111] hover:bg-[#fafaf8] transition-colors self-start sm:self-auto"
              >
                Open Exam Portal
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {ADMISSION_STAGES.map((stage) => (
                <article
                  key={stage.num}
                  className="rounded-3xl border border-black/[0.05] bg-white p-6 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-2.5">
                    <span className="font-mono text-xs text-[#8c8c85]">{stage.num}</span>
                    <h3 className="text-base font-medium tracking-[-0.015em] text-[#111111]">
                      {stage.title}
                    </h3>
                    <p className="text-xs text-[#6b6b66] leading-relaxed">{stage.desc}</p>
                  </div>
                  <p className="text-[11px] font-medium text-[#8c8c85] border-t border-black/[0.05] pt-3">
                    {stage.meta}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* People: Founders, Cabinet Heads & Core Members */}
        <section id="people" className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-10 sm:py-14">
          <div className="border-t border-black/[0.08] pt-10 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <h2 className="text-2xl sm:text-3xl font-normal tracking-[-0.03em] text-[#111111]">
                People
              </h2>
              <p className="text-xs text-[#6b6b66] max-w-sm">
                Faculty patron, cell heads, and active squad members.
              </p>
            </div>

            {/* Founders */}
            <div className="space-y-3">
              <h3 className="text-xs font-medium text-[#6b6b66]">Founders</h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {FOUNDERS.map((f) => (
                  <article
                    key={f.name}
                    className="rounded-3xl border border-black/[0.05] bg-white p-6 sm:p-7 flex flex-col sm:flex-row sm:items-start gap-5"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#111111] text-white text-xs font-medium">
                      {f.initials}
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h4 className="text-base font-medium tracking-[-0.015em] text-[#111111]">
                          {f.name}
                        </h4>
                        <span className="font-mono text-[11px] text-[#8c8c85]">{f.term}</span>
                      </div>
                      <p className="text-xs font-medium text-[#111111]/80">{f.title}</p>
                      <p className="text-[11px] text-[#8c8c85]">{f.affiliation}</p>
                      <p className="text-xs text-[#6b6b66] leading-relaxed pt-1">{f.bio}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Cabinet Heads */}
            <div className="space-y-3">
              <h3 className="text-xs font-medium text-[#6b6b66]">Cabinet Heads</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {CABINET_HEADS.map((h) => (
                  <article
                    key={h.name}
                    className="rounded-3xl border border-black/[0.05] bg-white p-6 space-y-4"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#111111] text-white text-xs font-medium">
                      {h.initials}
                    </span>
                    <div className="space-y-0.5">
                      <h4 className="text-sm font-medium text-[#111111]">{h.name}</h4>
                      <p className="text-xs text-[#6b6b66]">{h.role}</p>
                      <p className="text-[11px] text-[#8c8c85]">{h.division}</p>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Core Members */}
            <div className="space-y-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="text-xs font-medium text-[#6b6b66] mr-2">Core Members</h3>
                  {MEMBER_DIVISIONS.map((div) => (
                    <button
                      key={div}
                      type="button"
                      onClick={() => setActiveDivision(div)}
                      className={`h-8 rounded-full px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                        activeDivision === div
                          ? 'bg-[#111111] text-white'
                          : 'bg-white border border-black/[0.06] text-[#6b6b66] hover:text-[#111111]'
                      }`}
                    >
                      {div}
                    </button>
                  ))}
                </div>

                <div className="relative w-full md:w-64">
                  <Search className="w-4 h-4 text-[#8c8c85] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={memberQuery}
                    onChange={(e) => setMemberQuery(e.target.value)}
                    placeholder="Search members"
                    className="h-9 w-full rounded-full border border-black/[0.06] bg-white pl-9 pr-4 text-xs text-[#111111] placeholder:text-[#8c8c85] focus:outline-none focus:ring-2 focus:ring-[#111111]/15"
                  />
                </div>
              </div>

              {filteredMembers.length === 0 ? (
                <div className="rounded-3xl border border-black/[0.05] bg-white p-8 text-center text-xs text-[#6b6b66]">
                  No members match that filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {filteredMembers.map((m) => (
                    <article
                      key={m.name}
                      className="rounded-3xl border border-black/[0.05] bg-white p-5 flex items-center gap-3.5"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f2f2f0] text-[#111111] text-xs font-medium">
                        {m.initials}
                      </span>
                      <div className="min-w-0">
                        <h4 className="text-sm font-medium text-[#111111] truncate">{m.name}</h4>
                        <p className="text-[11px] text-[#6b6b66] truncate">
                          {m.role} · {m.division}
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Open Recruitment Drives */}
        <section id="drives" className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-10 sm:py-14">
          <div className="rounded-3xl border border-black/[0.05] bg-white p-7 sm:p-10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl sm:text-3xl font-normal tracking-[-0.03em] text-[#111111]">
                  Open recruitment drives
                </h2>
                <p className="text-xs text-[#6b6b66] mt-1">
                  Active drives pulled directly from the recruitment backend.
                </p>
              </div>
              <Link
                to="/exam-portal"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/[0.1] bg-[#f7f7f5] px-4 text-xs font-medium text-[#111111] hover:bg-[#f2f2f0] transition-colors self-start sm:self-auto"
              >
                Enter Exam Portal
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isLoadingDrives ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2].map((n) => (
                  <div key={n} className="h-36 rounded-2xl bg-[#f2f2f0] animate-pulse" />
                ))}
              </div>
            ) : drives.length === 0 ? (
              <div className="rounded-2xl bg-[#f7f7f5] border border-black/[0.04] p-8 text-center space-y-1.5">
                <p className="text-sm font-medium text-[#111111]">No drives open right now</p>
                <p className="text-xs text-[#6b6b66]">
                  Check back when the next intake opens, or sign in if you already have an account.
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
                      className="rounded-2xl border border-black/[0.06] bg-[#f7f7f5] p-6 flex flex-col justify-between gap-5"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#6b6b66]">
                          <span className="font-medium text-[#111111]">
                            {canApply ? 'Applications open' : 'Assessment phase'}
                          </span>
                          {drive.closes_at && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              Closes {new Date(drive.closes_at).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-medium tracking-[-0.015em] text-[#111111]">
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
                            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#111111] px-5 text-xs font-medium text-white hover:bg-[#27272a] transition-colors cursor-pointer"
                          >
                            Apply
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {isAssessment && (
                          <Link
                            to="/exam-portal"
                            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-5 text-xs font-medium text-[#111111] hover:bg-[#fafaf8] transition-colors"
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

      {/* Footer */}
      <footer className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 pt-4 pb-10">
        <div className="border-t border-black/[0.08] pt-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <BrandMark size="sm" subtitle="Software Development Cell, RBCET" />
            <p className="text-xs text-[#8c8c85]">© 2026 Collaborators · Nucleus Cell</p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#6b6b66]">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="rounded-full px-3 py-1.5 hover:bg-black/[0.04] hover:text-[#111111]"
              >
                {item.label}
              </a>
            ))}
            <Link
              to="/exam-portal"
              className="rounded-full px-3 py-1.5 hover:bg-black/[0.04] hover:text-[#111111]"
            >
              Exam Portal
            </Link>
            <Link
              to="/login"
              className="rounded-full bg-[#111111] px-4 py-1.5 text-white hover:bg-[#27272a]"
            >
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
