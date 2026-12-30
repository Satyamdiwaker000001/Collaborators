import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ClipboardCheck,
  FolderLock,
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
  { id: 'showcase', label: 'Showcase' },
  { id: 'ecosystem', label: 'Ecosystem' },
  { id: 'people', label: 'People' },
  { id: 'drives', label: 'Drives' },
] as const;

const ORGANIZATIONS = [
  {
    code: 'RBMI',
    name: 'RBMI Group of Institutions',
    tier: 'Parent Group',
    summary: 'Academic group overseeing degree programs, faculty governance, and institutional initiatives.',
  },
  {
    code: 'RBCET',
    name: 'RBCET',
    tier: 'Engineering Institute',
    summary: 'Campus housing computer science labs, faculty mentors, and student engineering teams.',
  },
  {
    code: 'NC',
    name: 'Nucleus Cell',
    tier: 'Technical Society',
    summary: 'Central body coordinating technical cells, reviews, and campus recruitment cycles.',
  },
  {
    code: 'SDC',
    name: 'Software Development Cell',
    tier: 'Engineering Unit',
    summary: 'Student unit maintaining Collaborators and delivering internal software with mentor oversight.',
  },
] as const;

const CAPABILITIES = [
  {
    icon: Users2,
    title: 'Team workspaces',
    detail: 'Projects, tasks, and updates stay inside each assigned squad.',
  },
  {
    icon: Target,
    title: 'Mentor reviews',
    detail: 'Developers submit PR links and mentors verify every task before tracking.',
  },
  {
    icon: FolderLock,
    title: 'Document storage',
    detail: 'Project files are kept private with formatted PDF downloads for squad members.',
  },
  {
    icon: ClipboardCheck,
    title: 'Exam portal',
    detail: 'Passkey-protected recruitment exams run separately with camera proctoring.',
  },
] as const;

const ADMISSION_STAGES = [
  {
    num: '01',
    title: 'Apply',
    desc: 'Submit your profile and resume during an open drive.',
  },
  {
    num: '02',
    title: 'Test',
    desc: 'Take a timed technical exam using your invite passkey.',
  },
  {
    num: '03',
    title: 'Interview',
    desc: 'Meet mentors for a practical review of fundamentals.',
  },
  {
    num: '04',
    title: 'Join a squad',
    desc: 'Get your account and start contributing to real projects.',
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
      <header className="sticky top-0 z-40 w-full bg-[#f2f2f0]/88 backdrop-blur-md border-b border-black/[0.06]">
        <div className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex shrink-0">
            <BrandMark size="md" subtitle="SDC · RBCET" />
          </Link>

          <nav className="hidden md:flex items-center gap-1 rounded-full bg-white/80 border border-black/[0.05] p-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="rounded-full px-4 py-1.5 text-xs font-medium text-[#6b6b66] hover:text-[#111111] hover:bg-[#f2f2f0] transition-colors"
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
        {/* Hero Showcase */}
        <section className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 pt-10 sm:pt-14 pb-10 sm:pb-14 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-8 space-y-3">
              <p className="text-xs font-medium text-[#6b6b66]">
                Software Development Cell · RBCET
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-[62px] font-normal tracking-[-0.04em] leading-[1.03] text-[#111111]">
                Collaborators
              </h1>
            </div>

            <div className="lg:col-span-4 space-y-4 lg:pb-1">
              <p className="text-sm sm:text-base text-[#6b6b66] leading-relaxed">
                Student engineering teams building real institutional software under faculty and
                mentor guidance.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to="/login"
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#111111] px-5 text-xs font-medium text-white hover:bg-[#27272a] transition-colors"
                >
                  Member Sign in
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                {hasLiveDrive ? (
                  <a
                    href="#drives"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-5 text-xs font-medium text-[#111111] hover:bg-[#fafaf8] transition-colors"
                  >
                    Open Drives ({isLoadingDrives ? '—' : drives.length})
                  </a>
                ) : (
                  <Link
                    to="/exam-portal"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-5 text-xs font-medium text-[#111111] hover:bg-[#fafaf8] transition-colors"
                  >
                    Exam Portal
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* Full-Width Showcase Hero Image */}
          <div className="relative w-full h-[300px] sm:h-[420px] lg:h-[520px] rounded-[32px] overflow-hidden bg-[#111111] shadow-[0_24px_60px_-30px_rgba(17,17,17,0.35)]">
            <img
              src="/login-visual.jpg"
              alt="Software Development Cell Lab at RBCET"
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 sm:bottom-8 sm:left-8 sm:right-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
              <div className="space-y-1">
                <p className="font-mono text-[11px] uppercase tracking-wider text-white/75">
                  RBMI Group · Nucleus Cell
                </p>
                <p className="text-lg sm:text-xl font-medium tracking-[-0.02em]">
                  Engineering workspace, reviews, and recruitment in one place.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 text-[11px] font-medium">
                <span className="rounded-full bg-white/15 backdrop-blur-md px-3 py-1">
                  {isLoadingDrives ? 'Checking drives…' : drives.length > 0 ? `${drives.length} open drive${drives.length === 1 ? '' : 's'}` : 'Drives closed'}
                </span>
                {hasScheduledExam && (
                  <span className="rounded-full bg-white text-[#111111] px-3 py-1">
                    Exam scheduled
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Studio Photo + Capabilities Showcase */}
        <section id="showcase" className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-10 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            <div className="lg:col-span-6 rounded-[32px] overflow-hidden bg-white min-h-[300px] shadow-[0_14px_40px_-24px_rgba(17,17,17,0.18)]">
              <img
                src="/showcase-team.jpg"
                alt="Student development team collaborating"
                className="h-full w-full object-cover object-center"
              />
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between gap-6">
              <div className="space-y-2 px-1">
                <p className="text-xs font-medium text-[#6b6b66]">Platform showcase</p>
                <h2 className="text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[#111111] leading-tight">
                  How squads work here.
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {CAPABILITIES.map((cap) => {
                  const Icon = cap.icon;
                  return (
                    <article
                      key={cap.title}
                      className="rounded-3xl border border-black/[0.05] bg-white p-6 space-y-3 hover:border-black/[0.14] transition-colors"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#f2f2f0] text-[#111111]">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="space-y-1">
                        <h3 className="text-base font-medium tracking-[-0.015em] text-[#111111]">
                          {cap.title}
                        </h3>
                        <p className="text-xs text-[#6b6b66] leading-relaxed">{cap.detail}</p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Matte Dark Institutional Showcase Band */}
        <section id="ecosystem" className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-6 sm:py-10">
          <div className="rounded-[36px] bg-[#111111] text-white p-7 sm:p-10 lg:p-12 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-medium text-white/55">Ecosystem</p>
                <h2 className="text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-white">
                  Institutional structure
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-white/60 max-w-sm">
                Operated inside the RBMI campus hierarchy from institute leadership to active squads.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {ORGANIZATIONS.map((org, idx) => (
                <article
                  key={org.code}
                  className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px] text-white/50 font-mono">
                      <span>0{idx + 1} · {org.code}</span>
                      <span>{org.tier}</span>
                    </div>
                    <h3 className="text-base font-medium tracking-[-0.015em] text-white">
                      {org.name}
                    </h3>
                  </div>
                  <p className="text-xs text-white/65 leading-relaxed">{org.summary}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* People Showcase */}
        <section id="people" className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-12 sm:py-16 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#6b6b66]">People</p>
              <h2 className="text-3xl sm:text-4xl font-normal tracking-[-0.03em] text-[#111111]">
                Founders, Heads &amp; Members
              </h2>
            </div>
            <p className="text-sm text-[#6b6b66] max-w-sm">
              Faculty guidance, cell heads, and the student developers building every project.
            </p>
          </div>

          {/* Founders */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {FOUNDERS.map((f) => (
              <article
                key={f.name}
                className="rounded-3xl border border-black/[0.05] bg-white p-7 flex flex-col sm:flex-row sm:items-start gap-5 hover:border-black/[0.14] transition-colors"
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#111111] text-white text-sm font-medium">
                  {f.initials}
                </div>
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-lg font-medium tracking-[-0.02em] text-[#111111]">
                      {f.name}
                    </h3>
                    <span className="font-mono text-[11px] text-[#8c8c85]">{f.term}</span>
                  </div>
                  <p className="text-xs font-medium text-[#111111]/80">{f.title}</p>
                  <p className="text-[11px] text-[#8c8c85]">{f.affiliation}</p>
                  <p className="text-xs text-[#6b6b66] leading-relaxed pt-1">{f.bio}</p>
                </div>
              </article>
            ))}
          </div>

          {/* Cabinet Heads */}
          <div className="space-y-3">
            <h3 className="text-xs font-medium text-[#6b6b66] px-1">Cabinet Heads</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {CABINET_HEADS.map((h) => (
                <article
                  key={h.name}
                  className="rounded-3xl border border-black/[0.05] bg-white p-6 space-y-4 hover:border-black/[0.14] transition-colors"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#111111] text-white text-xs font-medium">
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
                <h3 className="text-xs font-medium text-[#6b6b66] mr-2 px-1">Core Members</h3>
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
                    className="rounded-3xl border border-black/[0.05] bg-white p-5 flex items-center gap-3.5 hover:border-black/[0.14] transition-colors"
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
        </section>

        {/* How to Join + Open Drives */}
        <section id="drives" className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-6 sm:py-12">
          <div className="rounded-[36px] border border-black/[0.05] bg-white p-7 sm:p-10 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#6b6b66]">Recruitment</p>
                <h2 className="text-3xl font-normal tracking-[-0.03em] text-[#111111]">
                  How to join &amp; open drives
                </h2>
              </div>
              <Link
                to="/exam-portal"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/[0.1] bg-[#f7f7f5] px-5 text-xs font-medium text-[#111111] hover:bg-[#f2f2f0] transition-colors self-start sm:self-auto"
              >
                Open Exam Portal
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {ADMISSION_STAGES.map((stage) => (
                <div
                  key={stage.num}
                  className="rounded-2xl bg-[#f7f7f5] p-5 space-y-2"
                >
                  <span className="font-mono text-[11px] text-[#8c8c85]">{stage.num}</span>
                  <h3 className="text-sm font-medium text-[#111111]">{stage.title}</h3>
                  <p className="text-xs text-[#6b6b66] leading-relaxed">{stage.desc}</p>
                </div>
              ))}
            </div>

            {isLoadingDrives ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[1, 2].map((n) => (
                  <div key={n} className="h-36 rounded-2xl bg-[#f2f2f0] animate-pulse" />
                ))}
              </div>
            ) : drives.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-black/[0.12] p-8 text-center space-y-1.5">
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
      <footer className="w-full px-5 sm:px-8 lg:px-12 xl:px-16 pt-6 pb-10">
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
