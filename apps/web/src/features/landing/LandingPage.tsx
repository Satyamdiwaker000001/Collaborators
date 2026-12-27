import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  Github,
  Linkedin,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { usePublicOpenDrives, usePublicPortalStatus } from './hooks/usePublicRecruitment';
import { ApplicationModal } from './components/ApplicationModal';
import { CollaboratorsLogo } from '@/features/assessments/exam-portal/components/CollaboratorsLogo';
import { FontSizeControl } from '@/components/ui/FontSizeControl';
import type { PublicRecruitmentDrive } from '@/services/api/publicRecruitmentService';

const NAV_ITEMS = [
  { id: 'about', label: 'About' },
  { id: 'organizations', label: 'Ecosystem' },
  { id: 'systems', label: 'Systems' },
  { id: 'admissions', label: 'Admissions' },
  { id: 'people', label: 'People' },
  { id: 'drives', label: 'Open Drives' },
] as const;

const ORGANIZATIONS = [
  {
    code: 'RBMI',
    name: 'RBMI Group of Institutions',
    tier: 'Parent Group',
    summary: 'Institutional umbrella governing academic programs, research standards, and industry partnerships.',
  },
  {
    code: 'RBCET',
    name: 'RBCET',
    tier: 'Engineering Institute',
    summary: 'Academic campus housing computer science laboratories, faculty mentorship, and student engineering initiatives.',
  },
  {
    code: 'NC',
    name: 'Nucleus Cell',
    tier: 'Parent Technical Cell',
    summary: 'Central technical society coordinating specialized engineering cells, technical reviews, and campus-wide drives.',
  },
  {
    code: 'SDC',
    name: 'Software Development Cell',
    tier: 'Core Engineering Cell',
    summary: 'Production software unit behind Collaborators—building institutional systems through mentored student squads.',
  },
] as const;

const CHARTER_PILLARS = [
  {
    num: '01',
    title: 'Strict Data Boundaries',
    desc: 'Project workspaces, tasks, and documents remain isolated to assigned team members, their mentor, and administrators.',
  },
  {
    num: '02',
    title: 'Uploader-Only Privacy',
    desc: 'Personal files are encrypted at rest and restricted exclusively to the account that uploaded them.',
  },
  {
    num: '03',
    title: 'Objective Evaluation',
    desc: 'Every recruitment cycle pairs proctored passkey assessments with structured rubric interviews prior to merit ranking.',
  },
  {
    num: '04',
    title: 'Shared Accountability',
    desc: 'A lightweight progress tracker reports high-level goal completion across squads without exposing internal work.',
  },
] as const;

const SYSTEM_MODULES = [
  {
    index: '01',
    name: 'Team-Scoped Workspaces',
    category: 'Governance',
    detail: 'Projects, milestones, tasks, and submissions are accessible strictly to active team members, the assigned mentor, and administrators.',
  },
  {
    index: '02',
    name: 'Encrypted Document Vault',
    category: 'Security',
    detail: 'Shared project specifications are encrypted at rest with permission-checked downloads. Personal files stay accessible strictly to their uploader.',
  },
  {
    index: '03',
    name: 'Institutional Progress Tracker',
    category: 'Reporting',
    detail: 'A unified tracker displays high-level completion percentages across active squads without exposing private documents or internal task records.',
  },
  {
    index: '04',
    name: 'Proctored Assessment Portal',
    category: 'Admissions',
    detail: 'Passkey-gated technical examinations run in an isolated environment with structured rubric scoring prior to merit ranking.',
  },
] as const;

const ADMISSION_STAGES = [
  {
    step: 'I',
    title: 'Application & Screening',
    period: 'Stage 01',
    desc: 'Applicants submit profiles and resumes to open drives. Mentors screen qualifications and publish the shortlist.',
    deliverable: 'Resume + Skill Profile',
  },
  {
    step: 'II',
    title: 'Proctored Examination',
    period: 'Stage 02',
    desc: 'Shortlisted candidates receive unique passkeys to attempt timed technical assessments in the Exam Portal.',
    deliverable: 'Passkey Assessment Score',
  },
  {
    step: 'III',
    title: 'Panel Interview & Marks',
    period: 'Stage 03',
    desc: 'Structured jury interviews record rubric-based evaluations before compiling the combined merit list.',
    deliverable: 'Jury Marksheet + Ranking',
  },
  {
    step: 'IV',
    title: 'Squad Induction',
    period: 'Stage 04',
    desc: 'Selected developers receive institutional accounts and are assigned directly to active mentored squads.',
    deliverable: 'Active Squad Membership',
  },
] as const;

// Replace placeholder entries with official SDC directory records.
const FOUNDERS = [
  {
    initials: 'FP',
    name: 'Dr. Faculty Patron',
    title: 'Chief Patron & Founder',
    affiliation: 'Software Development Cell · RBCET',
    term: 'Est. 2024',
    bio: 'Oversees institutional charter, academic alignment, and long-term engineering governance across cohorts.',
  },
  {
    initials: 'LF',
    name: 'Lead Founder Name',
    title: 'Co-Founder & Lead Architect',
    affiliation: 'Platform & Systems Engineering · SDC',
    term: 'Cohort 2022–26',
    bio: 'Designed the Collaborators platform architecture, recruitment evaluation pipeline, and squad delivery model.',
  },
] as const;

const CABINET_HEADS = [
  { initials: 'TH', name: 'Technical Head', role: 'Head of Engineering', division: 'Core Systems & APIs' },
  { initials: 'DH', name: 'Design Head', role: 'Head of Product & UI/UX', division: 'Design Systems & Standards' },
  { initials: 'CH', name: 'Cloud & Security Head', role: 'Head of Infrastructure', division: 'Deployment & Security' },
  { initials: 'OH', name: 'Operations Head', role: 'Head of Recruitment & Jury', division: 'Assessments & Panels' },
] as const;

const MEMBER_DIVISIONS = ['All', 'Frontend', 'Backend', 'UI/UX', 'DevOps'] as const;

const CORE_MEMBERS = [
  { initials: 'M1', name: 'Member One', role: 'Core Developer', division: 'Frontend' },
  { initials: 'M2', name: 'Member Two', role: 'API Engineer', division: 'Backend' },
  { initials: 'M3', name: 'Member Three', role: 'Product Designer', division: 'UI/UX' },
  { initials: 'M4', name: 'Member Four', role: 'Site Reliability', division: 'DevOps' },
  { initials: 'M5', name: 'Member Five', role: 'React Engineer', division: 'Frontend' },
  { initials: 'M6', name: 'Member Six', role: 'Database Engineer', division: 'Backend' },
  { initials: 'M7', name: 'Member Seven', role: 'UI Systems Lead', division: 'UI/UX' },
  { initials: 'M8', name: 'Member Eight', role: 'CI/CD Specialist', division: 'DevOps' },
] as const;

export const LandingPage: React.FC = () => {
  const [selectedDrive, setSelectedDrive] = useState<PublicRecruitmentDrive | null>(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [activeDivision, setActiveDivision] = useState<(typeof MEMBER_DIVISIONS)[number]>('All');
  const [memberQuery, setMemberQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('about');

  const { data: openDrives, isLoading: isLoadingDrives } = usePublicOpenDrives();
  const { data: portalStatus } = usePublicPortalStatus();
  const drives = openDrives || [];
  const hasLiveDrive = Boolean(
    portalStatus?.hasLiveDrive ?? drives.some((d) => d.canApply !== false && d.phase !== 'ASSESSMENT' && d.phase !== 'SCREENING'),
  );
  const hasScheduledExam = Boolean(
    portalStatus?.hasScheduledExam || drives.some((d) => d.phase === 'ASSESSMENT' || d.hasScheduledExam),
  );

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

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0.01 },
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  const handleOpenApply = (drive: PublicRecruitmentDrive) => {
    setSelectedDrive(drive);
    setIsApplyModalOpen(true);
  };

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-white text-[#1a1a1a] antialiased selection:bg-[#0b2545] selection:text-white">
      {/* Institutional Masthead Navigation */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-sm border-b border-[#d6d3cc]">
        <div className="flex h-16 w-full items-center justify-between px-6 sm:px-10 lg:px-16">
          <Link to="/" className="focus-visible:outline-2 focus-visible:outline-[#0b2545]">
            <CollaboratorsLogo compact theme="light" subtitle="Software Development Cell" />
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-[#3d3b37]">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`relative py-1 transition-colors ${
                    isActive ? 'text-[#0b2545] font-semibold' : 'hover:text-[#0b2545]'
                  }`}
                >
                  {item.id === 'drives' ? `Open Drives (${drives.length})` : item.label}
                  <span
                    className={`absolute inset-x-0 -bottom-0.5 h-[2px] bg-[#9a7b4f] transition-opacity ${
                      isActive ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </a>
              );
            })}
            {hasScheduledExam && (
              <Link to="/exam-portal" className="py-1 hover:text-[#0b2545] transition-colors">
                Exam Portal
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="hidden md:inline-flex">
              <FontSizeControl variant="light" />
            </div>
            <Link
              to="/login"
              className="hidden sm:inline-flex h-10 items-center border border-[#d6d3cc] bg-white px-4 text-[12px] font-semibold uppercase tracking-[0.06em] text-[#0b2545] hover:border-[#0b2545] transition-colors"
            >
              Login
            </Link>
            {hasLiveDrive && (
              <a
                href="#drives"
                className="hidden sm:inline-flex h-10 items-center gap-2 bg-[#0b2545] px-5 text-[12px] font-semibold uppercase tracking-[0.06em] text-white hover:bg-[#133863] transition-colors"
              >
                Apply
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex lg:hidden h-10 w-10 items-center justify-center border border-[#d6d3cc] text-[#0b2545] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#d6d3cc] bg-white px-6 py-4 space-y-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2.5 text-[14px] font-medium text-[#0b2545] border-b border-[#eceae4] last:border-b-0"
              >
                {item.id === 'drives' ? `Open Drives (${drives.length})` : item.label}
              </a>
            ))}
            <div className="flex flex-wrap items-center gap-2 pt-3">
              <FontSizeControl variant="light" />
              <Link
                to="/exam-portal"
                className="inline-flex h-10 items-center border border-[#d6d3cc] px-4 text-[12px] font-semibold text-[#0b2545]"
              >
                Exam Portal
              </Link>
              <Link
                to="/login"
                className="inline-flex h-10 items-center bg-[#0b2545] px-4 text-[12px] font-semibold text-white"
              >
                Member Sign In
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Editorial Photo Hero Banner + Anchored Quick-Access Strip */}
      <section className="w-full bg-[#0b2545]">
        <div className="relative w-full overflow-hidden">
          <img
            src="/images/sdc-hero-lab.jpg"
            alt="Software Development Cell research lab"
            className="h-[440px] sm:h-[500px] lg:h-[540px] w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#08192e]/95 via-[#08192e]/52 to-[#08192e]/18"
          />
          <div className="absolute inset-0 flex items-end">
            <div className="w-full px-6 sm:px-10 lg:px-16 pb-10 sm:pb-14">
              <div className="max-w-3xl space-y-4">
                <p className="inline-block border-l-2 border-[#c8a45e] pl-3 font-mono text-[11px] uppercase tracking-[0.16em] text-[#e2c28c]">
                  RBCET · Nucleus Cell · Software Development Cell
                </p>
                <h1
                  className="font-display font-normal text-white leading-[1.04] tracking-[-0.025em]"
                  style={{ fontSize: 'clamp(2.25rem, 4.6vw, 4.15rem)' }}
                >
                  Advancing applied software engineering through mentored student squads.
                </h1>
                <p className="max-w-[58ch] text-[15px] leading-[1.6] text-slate-200">
                  The official collaborative workspace for project governance, structured technical
                  assessments, and institutional software delivery.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Institutional 3-Column Quick Action Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 border-t border-white/15 bg-[#08192e] text-white">
          <a
            href="#drives"
            className="group px-6 sm:px-10 lg:px-12 py-5 border-b md:border-b-0 md:border-r border-white/15 flex items-center justify-between gap-4 hover:bg-white/[0.04] transition-colors"
          >
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e2c28c]">
                01 / Admissions
              </p>
              <p className="mt-1 text-[14px] font-semibold">
                Open Recruitment Drives ({isLoadingDrives ? '—' : drives.length})
              </p>
            </div>
            <ArrowRight className="h-4 w-4 text-[#e2c28c] group-hover:translate-x-1 transition-transform" />
          </a>

          {hasScheduledExam ? (
            <Link
              to="/exam-portal"
              className="group px-6 sm:px-10 lg:px-12 py-5 border-b md:border-b-0 md:border-r border-white/15 flex items-center justify-between gap-4 hover:bg-white/[0.04] transition-colors"
            >
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e2c28c]">
                  02 / Assessment
                </p>
                <p className="mt-1 text-[14px] font-semibold">Candidate Exam Portal</p>
              </div>
              <ArrowUpRight className="h-4 w-4 text-[#e2c28c] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
            </Link>
          ) : (
            <div
              aria-disabled="true"
              className="px-6 sm:px-10 lg:px-12 py-5 border-b md:border-b-0 md:border-r border-white/15 flex items-center justify-between gap-4 opacity-55"
            >
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-slate-300">
                  02 / Assessment
                </p>
                <p className="mt-1 text-[14px] font-semibold text-slate-200">
                  Exam Portal (No Exam Scheduled)
                </p>
              </div>
            </div>
          )}

          <Link
            to="/login"
            className="group px-6 sm:px-10 lg:px-12 py-5 flex items-center justify-between gap-4 hover:bg-white/[0.04] transition-colors"
          >
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e2c28c]">
                03 / Workspace
              </p>
              <p className="mt-1 text-[14px] font-semibold">Member &amp; Mentor Sign In</p>
            </div>
            <ArrowRight className="h-4 w-4 text-[#e2c28c] group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </section>

      {/* About & Studio Feature */}
      <section id="about" className="w-full border-b border-[#d6d3cc] bg-white">
        <div className="w-full px-6 sm:px-10 lg:px-16 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-6 space-y-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9a7b4f]">
                About the Cell
              </p>
              <h2
                className="font-display font-normal text-[#0b2545] leading-[1.08] tracking-[-0.02em]"
                style={{ fontSize: 'clamp(1.85rem, 3vw, 2.75rem)' }}
              >
                An institutional engineering lab built for discipline, accountability, and craft.
              </h2>
              <p className="text-[15px] leading-[1.7] text-[#3d3b37] max-w-[58ch]">
                Operating under the Nucleus Cell at RBCET (RBMI Group of Institutions), the
                Software Development Cell trains developers in real-world software engineering
                workflows—from specification and architecture to code review and production
                deployment.
              </p>
              <dl className="grid grid-cols-3 gap-6 pt-6 border-t border-[#d6d3cc]">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5c5a55]">
                    Pipeline
                  </dt>
                  <dd className="mt-1 font-display text-3xl text-[#0b2545] tabular-nums">04</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5c5a55]">
                    Open Drives
                  </dt>
                  <dd className="mt-1 font-display text-3xl text-[#0b2545] tabular-nums">
                    {isLoadingDrives ? '—' : String(drives.length).padStart(2, '0')}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5c5a55]">
                    Access Model
                  </dt>
                  <dd className="mt-1 font-display text-3xl text-[#0b2545]">RBAC</dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-6 space-y-2.5">
              <div className="overflow-hidden border border-[#d6d3cc]">
                <img
                  src="/images/sdc-studio-team.jpg"
                  alt="Engineering students collaborating on architecture diagrams"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
              <p className="font-mono text-[11px] text-[#5c5a55]">
                FIG. 01 — Mentored architecture review and squad collaboration inside the SDC studio.
              </p>
            </div>
          </div>

          {/* Engineering Charter Strip */}
          <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#d6d3cc] bg-[#faf9f6]">
            {CHARTER_PILLARS.map((pillar) => (
              <div
                key={pillar.num}
                className="border-r border-b border-[#d6d3cc] p-6 space-y-2.5"
              >
                <span className="font-mono text-[11px] text-[#9a7b4f] tabular-nums">
                  {pillar.num}
                </span>
                <h3 className="text-[14px] font-semibold text-[#0b2545]">{pillar.title}</h3>
                <p className="text-[13px] leading-[1.6] text-[#4a4843]">{pillar.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Affiliated Organizations & Ecosystem */}
      <section id="organizations" className="w-full border-b border-[#d6d3cc] bg-[#f5f4f0]">
        <div className="w-full px-6 sm:px-10 lg:px-16 py-16 lg:py-24 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 border-b border-[#d6d3cc] pb-6">
            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9a7b4f]">
                Institutional Hierarchy
              </p>
              <h2
                className="font-display font-normal text-[#0b2545] tracking-[-0.02em] leading-[1.1]"
                style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.5rem)' }}
              >
                Affiliated Organizations &amp; Cells
              </h2>
            </div>
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#5c5a55]">
              RBMI → RBCET → Nucleus Cell → SDC
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#d6d3cc] bg-white">
            {ORGANIZATIONS.map((org) => (
              <div
                key={org.code}
                className="group border-r border-b border-[#d6d3cc] p-6 sm:p-7 flex flex-col justify-between gap-6 hover:bg-[#faf9f6] transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold tracking-[0.12em] text-[#0b2545]">
                      {org.code}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#9a7b4f]">
                      {org.tier}
                    </span>
                  </div>
                  <h3 className="font-display text-[22px] font-medium text-[#0b2545] leading-snug">
                    {org.name}
                  </h3>
                  <p className="text-[13.5px] leading-[1.6] text-[#4a4843]">{org.summary}</p>
                </div>
                <div className="h-[2px] w-10 bg-[#c8a45e] group-hover:w-20 transition-all duration-300" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Platform Systems */}
      <section id="systems" className="w-full border-b border-[#d6d3cc] bg-white">
        <div className="w-full px-6 sm:px-10 lg:px-16 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
            <div className="lg:col-span-4 lg:sticky lg:top-24 lg:self-start space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9a7b4f]">
                Platform Systems
              </p>
              <h2
                className="font-display font-normal text-[#0b2545] tracking-[-0.02em] leading-[1.1]"
                style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.5rem)' }}
              >
                Core Engineering Infrastructure
              </h2>
              <p className="text-[14px] leading-[1.65] text-[#4a4843]">
                Every system inside Collaborators enforces strict access limits tailored to teams,
                mentors, administrators, and candidates.
              </p>
            </div>

            <div className="lg:col-span-8 divide-y divide-[#d6d3cc] border-y border-[#d6d3cc]">
              {SYSTEM_MODULES.map((mod) => (
                <div
                  key={mod.index}
                  className="py-7 grid grid-cols-1 sm:grid-cols-12 gap-4 items-baseline hover:bg-[#faf9f6] px-2 -mx-2 transition-colors"
                >
                  <span className="sm:col-span-1 font-mono text-[12px] text-[#9a7b4f] tabular-nums">
                    {mod.index}
                  </span>
                  <div className="sm:col-span-4">
                    <h3 className="text-[16px] font-semibold text-[#0b2545]">{mod.name}</h3>
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#5c5a55]">
                      {mod.category}
                    </span>
                  </div>
                  <p className="sm:col-span-7 text-[14px] leading-[1.65] text-[#4a4843]">
                    {mod.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Admissions / Recruitment Pipeline */}
      <section id="admissions" className="w-full border-b border-[#08192e] bg-[#0b2545] text-white">
        <div className="w-full px-6 sm:px-10 lg:px-16 py-16 lg:py-24 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 border-b border-white/15 pb-6">
            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#e2c28c]">
                Admissions Process
              </p>
              <h2
                className="font-display font-normal text-white tracking-[-0.02em] leading-[1.1]"
                style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.5rem)' }}
              >
                Four-Stage Selection Chronology
              </h2>
            </div>
            <Link
              to="/exam-portal"
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-[#e2c28c] hover:text-white transition-colors"
            >
              Have a passkey? Exam Portal
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border-t border-l border-white/15">
            {ADMISSION_STAGES.map((stage) => (
              <div
                key={stage.step}
                className="border-r border-b border-white/15 p-6 sm:p-7 flex flex-col justify-between gap-6 hover:bg-white/[0.03] transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="font-display text-3xl text-[#e2c28c]">{stage.step}</span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-slate-300">
                      {stage.period}
                    </span>
                  </div>
                  <h3 className="text-[16px] font-semibold text-white">{stage.title}</h3>
                  <p className="text-[13.5px] leading-[1.6] text-slate-300">{stage.desc}</p>
                </div>
                <div className="pt-4 border-t border-white/10 font-mono text-[10px] uppercase tracking-[0.1em] text-[#e2c28c]">
                  Output: {stage.deliverable}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* People Directory — Founders, Cabinet Heads & Core Members */}
      <section id="people" className="w-full border-b border-[#d6d3cc] bg-white">
        <div className="w-full px-6 sm:px-10 lg:px-16 py-16 lg:py-24 space-y-16">
          {/* Founders */}
          <div className="space-y-8">
            <div className="border-b border-[#d6d3cc] pb-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9a7b4f]">
                Governing Council
              </p>
              <h2
                className="mt-1 font-display font-normal text-[#0b2545] tracking-[-0.02em]"
                style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.5rem)' }}
              >
                Founders &amp; Patrons
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-[#d6d3cc]">
              {FOUNDERS.map((person) => (
                <article
                  key={person.name}
                  className="border-r border-b border-[#d6d3cc] p-7 sm:p-8 flex flex-col sm:flex-row gap-6 items-start bg-[#faf9f6] hover:bg-white transition-colors"
                >
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center bg-[#0b2545] text-[#e2c28c] font-display text-2xl font-medium">
                    {person.initials}
                  </div>
                  <div className="flex-1 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#9a7b4f]">
                          {person.term}
                        </span>
                        <h3 className="mt-1 font-display text-2xl font-medium text-[#0b2545]">
                          {person.name}
                        </h3>
                        <p className="text-[13px] font-semibold text-[#1a1a1a]">{person.title}</p>
                        <p className="font-mono text-[11px] text-[#5c5a55]">{person.affiliation}</p>
                      </div>
                      <div className="flex items-center gap-1.5 text-[#5c5a55]">
                        <span className="flex h-8 w-8 items-center justify-center border border-[#d6d3cc] bg-white hover:border-[#0b2545] hover:text-[#0b2545] transition-colors">
                          <Linkedin className="h-3.5 w-3.5" />
                        </span>
                        <span className="flex h-8 w-8 items-center justify-center border border-[#d6d3cc] bg-white hover:border-[#0b2545] hover:text-[#0b2545] transition-colors">
                          <Github className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                    <p className="text-[13.5px] leading-[1.6] text-[#4a4843]">{person.bio}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Domain Heads & Jury */}
          <div className="space-y-8">
            <div className="border-b border-[#d6d3cc] pb-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9a7b4f]">
                Executive Cabinet
              </p>
              <h3 className="mt-1 font-display text-2xl sm:text-3xl font-normal text-[#0b2545]">
                Domain Heads &amp; Jury
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#d6d3cc]">
              {CABINET_HEADS.map((head) => (
                <div
                  key={head.name}
                  className="group border-r border-b border-[#d6d3cc] p-6 space-y-4 bg-white hover:bg-[#faf9f6] transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center bg-[#f5f4f0] border border-[#d6d3cc] font-mono text-[12px] font-bold text-[#0b2545] group-hover:bg-[#0b2545] group-hover:text-[#e2c28c] transition-colors">
                      {head.initials}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#9a7b4f]">
                      Cabinet
                    </span>
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-display text-xl font-medium text-[#0b2545]">{head.name}</h4>
                    <p className="text-[13px] font-medium text-[#1a1a1a]">{head.role}</p>
                    <p className="font-mono text-[11px] text-[#5c5a55]">{head.division}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Active Core Members with Search & Division Filters */}
          <div className="space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 border-b border-[#d6d3cc] pb-5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9a7b4f]">
                  Federal Cell Directory
                </p>
                <h3 className="mt-1 font-display text-2xl sm:text-3xl font-normal text-[#0b2545]">
                  Active Core Members ({filteredMembers.length})
                </h3>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5c5a55]" />
                  <input
                    type="text"
                    value={memberQuery}
                    onChange={(e) => setMemberQuery(e.target.value)}
                    placeholder="Filter directory…"
                    className="h-9 w-full sm:w-52 border border-[#d6d3cc] bg-[#faf9f6] pl-9 pr-3 text-[12px] text-[#0b2545] placeholder:text-[#7c7972] focus:border-[#0b2545] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {MEMBER_DIVISIONS.map((division) => (
                    <button
                      key={division}
                      type="button"
                      onClick={() => setActiveDivision(division)}
                      className={`h-9 px-3.5 text-[12px] font-semibold transition-colors cursor-pointer ${
                        activeDivision === division
                          ? 'bg-[#0b2545] text-white'
                          : 'border border-[#d6d3cc] bg-white text-[#4a4843] hover:border-[#0b2545]'
                      }`}
                    >
                      {division}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredMembers.length === 0 ? (
              <div className="border border-[#d6d3cc] bg-[#faf9f6] p-8 text-center text-[13px] text-[#5c5a55]">
                No members match the current search and division filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#d6d3cc]">
                {filteredMembers.map((member) => (
                  <div
                    key={member.name}
                    className="border-r border-b border-[#d6d3cc] p-5 flex items-center gap-3.5 bg-[#faf9f6] hover:bg-white transition-colors"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#0b2545] text-white font-mono text-[11px] font-semibold">
                      {member.initials}
                    </span>
                    <div className="min-w-0">
                      <h4 className="truncate text-[14px] font-semibold text-[#0b2545]">
                        {member.name}
                      </h4>
                      <p className="truncate text-[12px] text-[#4a4843]">{member.role}</p>
                      <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#9a7b4f]">
                        {member.division}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Open Recruitment Drives Bulletin — visible only when at least one drive is live */}
      {!isLoadingDrives && drives.length > 0 && (
        <section id="drives" className="w-full border-b border-[#d6d3cc] bg-[#f5f4f0]">
          <div className="w-full px-6 sm:px-10 lg:px-16 py-16 lg:py-24 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[#d6d3cc] pb-5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#9a7b4f]">
                  Admissions Bulletin
                </p>
                <h2
                  className="mt-1 font-display font-normal text-[#0b2545] tracking-[-0.02em]"
                  style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.5rem)' }}
                >
                  Open Recruitment Drives
                </h2>
              </div>
              <span className="font-mono text-[12px] text-[#4a4843] tabular-nums">
                {drives.length} Active
              </span>
            </div>

            <div className="divide-y divide-[#d6d3cc] border border-[#d6d3cc] bg-white">
              {drives.map((drive) => {
                const phase = drive.phase ?? 'INTAKE_OPEN';
                const isAssessment = phase === 'ASSESSMENT' || Boolean(drive.hasScheduledExam);
                const isScreening = phase === 'SCREENING';
                const canApply = !isAssessment && !isScreening && drive.canApply !== false;

                return (
                  <div
                    key={drive.id}
                    className="p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 hover:bg-[#faf9f6] transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-[0.12em]">
                        {isAssessment ? (
                          <span className="text-[#9a7b4f] font-bold">Assessment Phase</span>
                        ) : isScreening ? (
                          <span className="text-[#5c5a55] font-bold">Screening Phase</span>
                        ) : (
                          <span className="text-[#0b2545] font-bold">Open Notice</span>
                        )}
                        {canApply && drive.closes_at && (
                          <span className="inline-flex items-center gap-1 text-[#9a7b4f] tabular-nums">
                            <Clock className="h-3 w-3" />
                            Deadline {new Date(drive.closes_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-2xl font-medium text-[#0b2545]">
                        {drive.name}
                      </h3>
                      {isAssessment ? (
                        <p className="text-[13.5px] font-medium text-[#0b2545] max-w-[60ch]">
                          This drive is currently in the Assessment Phase. Applications are closed; shortlisted candidates can proceed to take the exam.
                        </p>
                      ) : isScreening ? (
                        <p className="text-[13.5px] text-[#4a4843] max-w-[60ch]">
                          Applications are closed. This drive is currently in the screening phase.
                        </p>
                      ) : (
                        drive.description && (
                          <p className="text-[13.5px] text-[#4a4843] max-w-[60ch]">
                            {drive.description}
                          </p>
                        )
                      )}
                    </div>

                    {isAssessment ? (
                      <Link
                        to="/exam-portal"
                        className="inline-flex h-10 shrink-0 items-center gap-2 bg-[#c8a45e] px-5 text-[12px] font-bold uppercase tracking-[0.06em] text-[#08192e] hover:bg-[#d8b774] transition-colors"
                      >
                        Take Exam
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : canApply ? (
                      <button
                        type="button"
                        onClick={() => handleOpenApply(drive)}
                        className="inline-flex h-10 shrink-0 items-center gap-2 bg-[#0b2545] px-5 text-[12px] font-semibold uppercase tracking-[0.06em] text-white hover:bg-[#133863] transition-colors cursor-pointer"
                      >
                        Apply Now
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <span className="inline-flex h-10 shrink-0 items-center border border-[#d6d3cc] bg-[#faf9f6] px-4 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5c5a55]">
                        Applications Closed
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Institutional Footer */}
      <footer className="w-full bg-[#08192e] text-slate-300">
        <div className="w-full px-6 sm:px-10 lg:px-16 py-14 grid grid-cols-1 md:grid-cols-12 gap-8 border-b border-white/10">
          <div className="md:col-span-6 space-y-3">
            <CollaboratorsLogo compact theme="dark" subtitle="RBCET · RBMI Group" />
            <p className="max-w-[46ch] text-[13px] leading-[1.6] text-slate-300">
              Official engineering workspace of the Software Development Cell under Nucleus Cell,
              RBCET, and RBMI Group of Institutions.
            </p>
          </div>
          <div className="md:col-span-3 space-y-2.5 text-[12px]">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e2c28c]">
              Directory
            </p>
            <div className="flex flex-col gap-2">
              <a href="#about" className="hover:text-white transition-colors">About the Cell</a>
              <a href="#organizations" className="hover:text-white transition-colors">Ecosystem</a>
              <a href="#systems" className="hover:text-white transition-colors">Systems</a>
              <a href="#people" className="hover:text-white transition-colors">People &amp; Council</a>
            </div>
          </div>
          <div className="md:col-span-3 space-y-2.5 text-[12px]">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#e2c28c]">
              Portals
            </p>
            <div className="flex flex-col gap-2">
              <a href="#drives" className="hover:text-white transition-colors">Open Drives</a>
              <Link to="/exam-portal" className="hover:text-white transition-colors">Exam Portal</Link>
              <Link to="/login" className="hover:text-white transition-colors">Member Login</Link>
            </div>
          </div>
        </div>
        <div className="w-full px-6 sm:px-10 lg:px-16 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400 font-mono">
          <span>Software Development Cell · Nucleus Cell · RBCET · RBMI</span>
          <span>Collaborators Workspace</span>
        </div>
      </footer>

      {selectedDrive && (
        <ApplicationModal
          isOpen={isApplyModalOpen}
          onClose={() => {
            setIsApplyModalOpen(false);
            setSelectedDrive(null);
          }}
          drive={selectedDrive}
        />
      )}
    </div>
  );
};
