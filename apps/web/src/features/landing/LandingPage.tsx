import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Menu, Search, X } from 'lucide-react';
import { BrandMark } from '@/components/shared/BrandMark';
import { usePublicOpenDrives, usePublicPortalStatus } from './hooks/usePublicRecruitment';
import { ApplicationModal } from './components/ApplicationModal';
import type { PublicRecruitmentDrive } from '@/services/api/publicRecruitmentService';

const NAV_ITEMS = [
  { num: '01', id: 'systems', label: 'SYSTEMS' },
  { num: '02', id: 'lineage', label: 'LINEAGE' },
  { num: '03', id: 'roster', label: 'ROSTER' },
  { num: '04', id: 'drives', label: 'DRIVES' },
] as const;

const SYSTEMS_INDEX = [
  {
    code: 'SYS-01',
    name: 'Team Workspaces',
    scope: 'ADMIN / MENTOR / DEV',
    summary: 'Projects, milestones, and tasks scoped strictly to each assigned squad.',
  },
  {
    code: 'SYS-02',
    name: 'PR Link Reviews',
    scope: 'LEAD / MENTOR',
    summary: 'Team leads assign tasks, developers submit PR links, and mentors verify completion.',
  },
  {
    code: 'SYS-03',
    name: 'Document Storage',
    scope: 'SQUAD READ / LEAD WRITE',
    summary: 'Specifications stored privately as structured Markdown with formatted PDF export.',
  },
  {
    code: 'SYS-04',
    name: 'Assessment Portal',
    scope: 'CANDIDATES',
    summary: 'Separate passkey-gated examination environment with live camera proctoring.',
  },
] as const;

const LINEAGE = [
  {
    num: '01',
    code: 'RBMI',
    name: 'RBMI Group of Institutions',
    tier: 'PARENT GROUP',
    desc: 'Academic group overseeing degree programs, faculty governance, and institutional initiatives.',
  },
  {
    num: '02',
    code: 'RBCET',
    name: 'RBCET',
    tier: 'INSTITUTE',
    desc: 'Engineering campus housing computer science labs, faculty mentors, and project cohorts.',
  },
  {
    num: '03',
    code: 'NC',
    name: 'Nucleus Cell',
    tier: 'TECHNICAL SOCIETY',
    desc: 'Central student body coordinating technical cells, reviews, and recruitment cycles.',
  },
  {
    num: '04',
    code: 'SDC',
    name: 'Software Development Cell',
    tier: 'ENGINEERING UNIT',
    desc: 'Unit operating Collaborators and shipping internal software under mentor supervision.',
  },
] as const;

const FOUNDERS = [
  {
    code: 'F-01',
    name: 'Dr. Faculty Patron',
    title: 'Chief Patron & Founder',
    org: 'Software Development Cell, RBCET',
    term: 'EST. 2024',
    bio: 'Oversees institutional alignment, faculty mentorship, and governance across cohorts.',
  },
  {
    code: 'F-02',
    name: 'Lead Founder Name',
    title: 'Co-Founder & Lead Architect',
    org: 'Platform Engineering, SDC',
    term: '2022–26',
    bio: 'Designed the initial Collaborators architecture, recruitment flow, and squad structure.',
  },
] as const;

const HEADS = [
  { code: 'H-01', name: 'Technical Head', role: 'Engineering', area: 'Core Systems & APIs' },
  { code: 'H-02', name: 'Design Head', role: 'Product & UI', area: 'Interface Standards' },
  { code: 'H-03', name: 'Cloud & Security Head', role: 'Infrastructure', area: 'Deployment & Access' },
  { code: 'H-04', name: 'Operations Head', role: 'Recruitment', area: 'Assessments & Panels' },
] as const;

const DIVISIONS = ['ALL', 'FRONTEND', 'BACKEND', 'UI/UX', 'DEVOPS'] as const;

const MEMBERS = [
  { id: 'SDC-01', name: 'Member One', role: 'Core Developer', division: 'FRONTEND' },
  { id: 'SDC-02', name: 'Member Two', role: 'API Engineer', division: 'BACKEND' },
  { id: 'SDC-03', name: 'Member Three', role: 'Product Designer', division: 'UI/UX' },
  { id: 'SDC-04', name: 'Member Four', role: 'Site Reliability', division: 'DEVOPS' },
  { id: 'SDC-05', name: 'Member Five', role: 'React Engineer', division: 'FRONTEND' },
  { id: 'SDC-06', name: 'Member Six', role: 'Database Engineer', division: 'BACKEND' },
  { id: 'SDC-07', name: 'Member Seven', role: 'UI Engineer', division: 'UI/UX' },
  { id: 'SDC-08', name: 'Member Eight', role: 'CI/CD Specialist', division: 'DEVOPS' },
] as const;

export const LandingPage: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedDrive, setSelectedDrive] = useState<PublicRecruitmentDrive | null>(null);
  const [activeDiv, setActiveDiv] = useState<(typeof DIVISIONS)[number]>('ALL');
  const [query, setQuery] = useState('');

  const { data: drivesRes, isLoading: loadingDrives } = usePublicOpenDrives();
  const { data: portalStatus } = usePublicPortalStatus();

  const drives: PublicRecruitmentDrive[] = Array.isArray(drivesRes)
    ? drivesRes
    : Array.isArray((drivesRes as any)?.data)
      ? (drivesRes as any).data
      : [];

  const hasScheduledExam =
    portalStatus?.hasScheduledExam ||
    drives.some((d) => d.phase === 'ASSESSMENT' || d.hasScheduledExam);

  const filteredMembers = MEMBERS.filter((m) => {
    const divOk = activeDiv === 'ALL' || m.division === activeDiv;
    const q = query.trim().toLowerCase();
    const qOk =
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.role.toLowerCase().includes(q) ||
      m.id.toLowerCase().includes(q);
    return divOk && qOk;
  });

  return (
    <div className="min-h-dvh w-full bg-white text-[#09090b] antialiased selection:bg-[#09090b] selection:text-white">
      {/* Top Masthead */}
      <header className="sticky top-0 z-40 w-full bg-white border-b border-[#e4e4e7]">
        <div className="w-full h-14 flex items-center justify-between">
          <Link
            to="/"
            className="h-full px-5 sm:px-8 flex items-center border-r border-[#e4e4e7] shrink-0"
          >
            <BrandMark size="sm" />
          </Link>

          <nav className="hidden lg:flex items-center h-full flex-1 px-8 gap-8">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="font-mono text-[11px] tracking-[0.06em] text-[#71717a] hover:text-[#09090b] transition-colors flex items-center gap-1.5"
              >
                <span className="text-[#a1a1aa]">{item.num}</span>
                <span>{item.label}</span>
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center h-full shrink-0">
            <Link
              to="/exam-portal"
              className="h-full px-6 flex items-center border-l border-[#e4e4e7] font-mono text-[11px] tracking-[0.06em] text-[#09090b] hover:bg-[#f4f4f5] transition-colors"
            >
              EXAM PORTAL
            </Link>
            <Link
              to="/login"
              className="h-full px-7 flex items-center gap-2 bg-[#09090b] text-white font-mono text-[11px] tracking-[0.06em] hover:bg-[#1d4ed8] transition-colors"
            >
              SIGN IN
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            className="md:hidden h-full px-5 border-l border-[#e4e4e7] text-[#09090b] cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-[#e4e4e7] bg-white divide-y divide-[#e4e4e7]">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between px-5 py-3.5 font-mono text-xs text-[#09090b]"
              >
                <span>{item.label}</span>
                <span className="text-[#a1a1aa]">{item.num}</span>
              </a>
            ))}
            <div className="grid grid-cols-2 divide-x divide-[#e4e4e7]">
              <Link
                to="/exam-portal"
                onClick={() => setMenuOpen(false)}
                className="py-3.5 text-center font-mono text-xs text-[#09090b]"
              >
                EXAM PORTAL
              </Link>
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="py-3.5 text-center font-mono text-xs bg-[#09090b] text-white"
              >
                SIGN IN ↗
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="w-full">
        {/* Hero: Asymmetric Exposed Swiss Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#e4e4e7]">
          {/* Left Metadata Rail */}
          <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[#e4e4e7] flex flex-col justify-between">
            <div className="p-6 sm:p-8 space-y-5 font-mono text-[11px] tracking-[0.04em]">
              <div className="space-y-1">
                <p className="text-[#a1a1aa]">UNIT</p>
                <p className="text-[#09090b]">SOFTWARE DEVELOPMENT CELL</p>
              </div>
              <div className="space-y-1">
                <p className="text-[#a1a1aa]">INSTITUTE</p>
                <p className="text-[#09090b]">RBCET / RBMI GROUP</p>
              </div>
              <div className="space-y-1">
                <p className="text-[#a1a1aa]">PARENT SOCIETY</p>
                <p className="text-[#09090b]">NUCLEUS CELL</p>
              </div>
            </div>

            <div className="border-t border-[#e4e4e7] divide-y divide-[#e4e4e7] font-mono text-[11px]">
              <div className="px-6 sm:px-8 py-3.5 flex items-center justify-between">
                <span className="text-[#71717a]">OPEN DRIVES</span>
                <span className="text-[#09090b] font-semibold">
                  {loadingDrives ? '—' : drives.length}
                </span>
              </div>
              <div className="px-6 sm:px-8 py-3.5 flex items-center justify-between">
                <span className="text-[#71717a]">EXAM PORTAL</span>
                <span className={hasScheduledExam ? 'text-[#1d4ed8] font-semibold' : 'text-[#09090b]'}>
                  {hasScheduledExam ? 'SCHEDULED' : 'STANDBY'}
                </span>
              </div>
            </div>
          </div>

          {/* Right Monumental Title & 3-Column Strip */}
          <div className="lg:col-span-9 flex flex-col justify-between">
            <div className="px-6 sm:px-10 lg:px-12 py-12 sm:py-16 lg:py-20 space-y-6">
              <p className="font-mono text-[11px] tracking-[0.1em] text-[#1d4ed8]">
                [ DIRECTORY &amp; INTERNAL WORKSPACE ]
              </p>
              <h1 className="text-[clamp(2.5rem,7vw,5.75rem)] font-medium tracking-[-0.045em] leading-[0.95] text-[#09090b]">
                Collaborators
              </h1>
              <p className="text-base sm:text-lg text-[#52525b] max-w-2xl leading-relaxed">
                Official engineering showcase and squad operations platform for the Software
                Development Cell at RBCET.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/login"
                  className="inline-flex h-11 items-center gap-2.5 bg-[#09090b] text-white px-6 font-mono text-xs tracking-[0.05em] hover:bg-[#1d4ed8] transition-colors"
                >
                  OPEN WORKSPACE
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#drives"
                  className="inline-flex h-11 items-center gap-2 border border-[#09090b] text-[#09090b] px-6 font-mono text-xs tracking-[0.05em] hover:bg-[#f4f4f5] transition-colors"
                >
                  VIEW DRIVES
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 border-t border-[#e4e4e7] divide-y sm:divide-y-0 sm:divide-x divide-[#e4e4e7]">
              <div className="p-6 sm:p-7 space-y-1.5">
                <p className="font-mono text-[10px] text-[#a1a1aa]">A / PURPOSE</p>
                <p className="text-xs text-[#27272a] leading-relaxed">
                  Student squads building and maintaining campus software projects.
                </p>
              </div>
              <div className="p-6 sm:p-7 space-y-1.5">
                <p className="font-mono text-[10px] text-[#a1a1aa]">B / ACCESS</p>
                <p className="text-xs text-[#27272a] leading-relaxed">
                  Dedicated workspaces for Admins, Mentors, Team Leads, and Developers.
                </p>
              </div>
              <div className="p-6 sm:p-7 space-y-1.5">
                <p className="font-mono text-[10px] text-[#a1a1aa]">C / ENTRY</p>
                <p className="text-xs text-[#27272a] leading-relaxed">
                  Open recruitment intake followed by passkey testing and interviews.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 01 / Systems Index Table */}
        <section id="systems" className="border-b border-[#e4e4e7]">
          <div className="px-6 sm:px-8 py-5 border-b border-[#e4e4e7] flex items-center justify-between">
            <h2 className="font-mono text-xs tracking-[0.08em] text-[#09090b]">
              01 / SYSTEMS INDEX
            </h2>
            <span className="font-mono text-[11px] text-[#a1a1aa]">04 MODULES</span>
          </div>

          <div className="divide-y divide-[#e4e4e7]">
            {SYSTEMS_INDEX.map((sys) => (
              <div
                key={sys.code}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 px-6 sm:px-8 py-6 hover:bg-[#fafafa] transition-colors items-baseline"
              >
                <span className="md:col-span-2 font-mono text-xs text-[#1d4ed8]">{sys.code}</span>
                <h3 className="md:col-span-3 text-lg font-medium tracking-[-0.02em] text-[#09090b]">
                  {sys.name}
                </h3>
                <p className="md:col-span-5 text-sm text-[#52525b] leading-relaxed">
                  {sys.summary}
                </p>
                <span className="md:col-span-2 md:text-right font-mono text-[10px] tracking-[0.05em] text-[#71717a]">
                  {sys.scope}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 02 / Lineage Flush 4-Cell Grid */}
        <section id="lineage" className="border-b border-[#e4e4e7]">
          <div className="px-6 sm:px-8 py-5 border-b border-[#e4e4e7] flex items-center justify-between">
            <h2 className="font-mono text-xs tracking-[0.08em] text-[#09090b]">
              02 / INSTITUTIONAL LINEAGE
            </h2>
            <span className="font-mono text-[11px] text-[#a1a1aa]">RBMI → SDC</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#e4e4e7]">
            {LINEAGE.map((org) => (
              <article
                key={org.code}
                className="group p-6 sm:p-8 flex flex-col justify-between gap-8 hover:bg-[#09090b] hover:text-white transition-colors"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between font-mono text-[11px] text-[#a1a1aa] group-hover:text-white/50">
                    <span>{org.num}</span>
                    <span>{org.tier}</span>
                  </div>
                  <p className="text-3xl font-medium tracking-[-0.03em]">{org.code}</p>
                  <h3 className="text-sm font-medium">{org.name}</h3>
                </div>
                <p className="text-xs text-[#52525b] group-hover:text-white/75 leading-relaxed">
                  {org.desc}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* 03 / Roster Ledger */}
        <section id="roster" className="border-b border-[#e4e4e7]">
          <div className="px-6 sm:px-8 py-5 border-b border-[#e4e4e7] flex items-center justify-between">
            <h2 className="font-mono text-xs tracking-[0.08em] text-[#09090b]">
              03 / PEOPLE &amp; ROSTER
            </h2>
            <span className="font-mono text-[11px] text-[#a1a1aa]">
              {FOUNDERS.length + HEADS.length + MEMBERS.length} LISTED
            </span>
          </div>

          {/* Founders */}
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#e4e4e7] border-b border-[#e4e4e7]">
            {FOUNDERS.map((f) => (
              <div key={f.code} className="p-6 sm:p-8 space-y-3">
                <div className="flex items-center justify-between font-mono text-[11px] text-[#71717a]">
                  <span>{f.code} · FOUNDER</span>
                  <span>{f.term}</span>
                </div>
                <h3 className="text-2xl font-medium tracking-[-0.025em] text-[#09090b]">
                  {f.name}
                </h3>
                <p className="text-xs font-medium text-[#1d4ed8]">
                  {f.title} — {f.org}
                </p>
                <p className="text-sm text-[#52525b] leading-relaxed">{f.bio}</p>
              </div>
            ))}
          </div>

          {/* Cabinet Heads */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#e4e4e7] border-b border-[#e4e4e7]">
            {HEADS.map((h) => (
              <div key={h.code} className="p-6 space-y-2">
                <p className="font-mono text-[10px] text-[#a1a1aa]">{h.code}</p>
                <h4 className="text-base font-medium text-[#09090b]">{h.name}</h4>
                <p className="text-xs text-[#52525b]">{h.role}</p>
                <p className="text-[11px] text-[#a1a1aa]">{h.area}</p>
              </div>
            ))}
          </div>

          {/* Core Members Filter Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-[#e4e4e7]">
            <div className="flex flex-wrap items-center divide-x divide-[#e4e4e7] border-b md:border-b-0 border-[#e4e4e7]">
              {DIVISIONS.map((div) => (
                <button
                  key={div}
                  type="button"
                  onClick={() => setActiveDiv(div)}
                  className={`px-4 py-3 font-mono text-[11px] tracking-[0.05em] transition-colors cursor-pointer ${
                    activeDiv === div
                      ? 'bg-[#09090b] text-white'
                      : 'text-[#52525b] hover:bg-[#f4f4f5]'
                  }`}
                >
                  {div}
                </button>
              ))}
            </div>

            <div className="relative flex-1 md:max-w-xs md:border-l border-[#e4e4e7]">
              <Search className="w-3.5 h-3.5 text-[#a1a1aa] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search roster..."
                className="w-full h-11 bg-transparent pl-10 pr-4 font-mono text-xs text-[#09090b] placeholder:text-[#a1a1aa] focus:outline-none focus:bg-[#fafafa]"
              />
            </div>
          </div>

          {/* Core Members Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#fafafa] border-b border-[#e4e4e7] font-mono text-[10px] tracking-[0.06em] text-[#71717a]">
                <tr>
                  <th className="py-3 px-6 sm:px-8">ID</th>
                  <th className="py-3 px-6">NAME</th>
                  <th className="py-3 px-6">ROLE</th>
                  <th className="py-3 px-6 sm:px-8 text-right">DIVISION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e4e4e7] text-sm">
                {filteredMembers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center font-mono text-xs text-[#71717a]">
                      NO MATCHING MEMBERS
                    </td>
                  </tr>
                ) : (
                  filteredMembers.map((m) => (
                    <tr key={m.id} className="hover:bg-[#fafafa] transition-colors">
                      <td className="py-3.5 px-6 sm:px-8 font-mono text-xs text-[#71717a]">
                        {m.id}
                      </td>
                      <td className="py-3.5 px-6 font-medium text-[#09090b]">{m.name}</td>
                      <td className="py-3.5 px-6 text-[#52525b]">{m.role}</td>
                      <td className="py-3.5 px-6 sm:px-8 text-right font-mono text-[11px] text-[#09090b]">
                        {m.division}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* 04 / Recruitment Drives */}
        <section id="drives" className="border-b border-[#e4e4e7]">
          <div className="px-6 sm:px-8 py-5 border-b border-[#e4e4e7] flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-mono text-xs tracking-[0.08em] text-[#09090b]">
              04 / OPEN RECRUITMENT DRIVES
            </h2>
            <Link
              to="/exam-portal"
              className="font-mono text-[11px] text-[#1d4ed8] hover:underline inline-flex items-center gap-1"
            >
              ENTER EXAM PORTAL
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loadingDrives ? (
            <div className="p-8 font-mono text-xs text-[#71717a]">LOADING DRIVES...</div>
          ) : drives.length === 0 ? (
            <div className="px-6 sm:px-8 py-12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-base font-medium text-[#09090b]">
                  No recruitment drives are open right now.
                </p>
                <p className="text-xs text-[#71717a]">
                  New drives appear here automatically when published by an administrator.
                </p>
              </div>
              <Link
                to="/login"
                className="inline-flex h-10 items-center gap-2 border border-[#09090b] px-5 font-mono text-xs text-[#09090b] hover:bg-[#09090b] hover:text-white transition-colors self-start"
              >
                MEMBER LOGIN
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#e4e4e7]">
              {drives.map((drive) => {
                const canApply = drive.canApply !== false && drive.phase !== 'ASSESSMENT';
                const isAssessment = drive.phase === 'ASSESSMENT' || drive.hasScheduledExam;

                return (
                  <div
                    key={drive.id}
                    className="grid grid-cols-1 md:grid-cols-12 gap-4 px-6 sm:px-8 py-6 items-center hover:bg-[#fafafa] transition-colors"
                  >
                    <div className="md:col-span-5 space-y-1">
                      <p className="font-mono text-[10px] text-[#1d4ed8]">
                        {canApply ? 'APPLICATIONS OPEN' : 'ASSESSMENT PHASE'}
                      </p>
                      <h3 className="text-lg font-medium text-[#09090b]">{drive.name}</h3>
                    </div>
                    <p className="md:col-span-4 text-xs text-[#52525b] leading-relaxed">
                      {drive.description || 'Technical cohort intake drive.'}
                    </p>
                    <div className="md:col-span-3 flex flex-wrap md:justify-end gap-2">
                      {canApply && (
                        <button
                          type="button"
                          onClick={() => setSelectedDrive(drive)}
                          className="inline-flex h-9 items-center gap-1.5 bg-[#09090b] text-white px-4 font-mono text-[11px] hover:bg-[#1d4ed8] transition-colors cursor-pointer"
                        >
                          APPLY
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {isAssessment && (
                        <Link
                          to="/exam-portal"
                          className="inline-flex h-9 items-center gap-1.5 border border-[#09090b] text-[#09090b] px-4 font-mono text-[11px] hover:bg-[#f4f4f5] transition-colors"
                        >
                          EXAM
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#e4e4e7] font-mono text-[11px] text-[#71717a]">
        <div className="px-6 sm:px-8 py-6">
          © 2026 COLLABORATORS
        </div>
        <div className="px-6 sm:px-8 py-6">
          SOFTWARE DEVELOPMENT CELL · RBCET
        </div>
        <div className="px-6 sm:px-8 py-6 flex items-center sm:justify-end gap-5">
          <Link to="/exam-portal" className="hover:text-[#09090b]">
            EXAM PORTAL
          </Link>
          <Link to="/login" className="hover:text-[#09090b]">
            SIGN IN ↗
          </Link>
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
