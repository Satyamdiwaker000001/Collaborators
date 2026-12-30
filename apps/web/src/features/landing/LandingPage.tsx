import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Menu,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { BrandMark } from '@/components/shared/BrandMark';
import {
  usePublicOpenDrives,
  usePublicPortalStatus,
  useSubmitCandidateApplication,
} from './hooks/usePublicRecruitment';
import type {
  PublicRecruitmentDrive,
  SubmitApplicationResponse,
} from '@/services/api/publicRecruitmentService';

/* -------------------------------------------------------------------------- */
/*  Editable SDC Directory Data (swap names, photos & links anytime)          */
/* -------------------------------------------------------------------------- */

const HEAD_OF_SDC = {
  code: '01',
  initials: 'HS',
  photoUrl: '' as string, // e.g. '/team/head.jpg'
  name: 'Dr. Head of SDC',
  role: 'Head of Software Development Cell',
  department: 'Department of Computer Science & Engineering, RBCET',
  email: 'head.sdc@collaborators.org',
  bio: 'Leads the cell’s engineering curriculum, mentor allocation, and institutional software initiatives. Oversees quality standards across active student project squads.',
  github: 'https://github.com/Satyamdiwaker000001/Collaborators',
  linkedin: '',
};

const FOUNDER_OF_SDC = {
  code: '02',
  initials: 'FS',
  photoUrl: '' as string, // e.g. '/team/founder.jpg'
  name: 'Founder Name',
  role: 'Founder, Software Development Cell',
  term: 'Cohort 2022–26',
  department: 'Nucleus Cell · RBCET',
  email: 'founder.sdc@collaborators.org',
  bio: 'Established the Software Development Cell and designed the Collaborators platform to give student developers a structured environment to build real campus software.',
  github: 'https://github.com/Satyamdiwaker000001',
  linkedin: '',
};

const MEMBER_DIVISIONS = ['ALL', 'FRONTEND', 'BACKEND', 'UI/UX', 'DEVOPS'] as const;

const SDC_MEMBERS: ReadonlyArray<{
  id: string;
  initials: string;
  name: string;
  role: string;
  division: Exclude<(typeof MEMBER_DIVISIONS)[number], 'ALL'>;
  github?: string;
}> = [
  { id: 'SDC-01', initials: 'M1', name: 'Member One', role: 'Core Developer', division: 'FRONTEND', github: 'https://github.com' },
  { id: 'SDC-02', initials: 'M2', name: 'Member Two', role: 'API Engineer', division: 'BACKEND', github: 'https://github.com' },
  { id: 'SDC-03', initials: 'M3', name: 'Member Three', role: 'Product Designer', division: 'UI/UX', github: 'https://github.com' },
  { id: 'SDC-04', initials: 'M4', name: 'Member Four', role: 'Site Reliability', division: 'DEVOPS', github: 'https://github.com' },
  { id: 'SDC-05', initials: 'M5', name: 'Member Five', role: 'React Engineer', division: 'FRONTEND', github: 'https://github.com' },
  { id: 'SDC-06', initials: 'M6', name: 'Member Six', role: 'Database Engineer', division: 'BACKEND', github: 'https://github.com' },
  { id: 'SDC-07', initials: 'M7', name: 'Member Seven', role: 'UI Engineer', division: 'UI/UX', github: 'https://github.com' },
  { id: 'SDC-08', initials: 'M8', name: 'Member Eight', role: 'CI/CD Specialist', division: 'DEVOPS', github: 'https://github.com' },
];

const NAV_LINKS = [
  { href: '#head', label: 'HEAD' },
  { href: '#founder', label: 'FOUNDER' },
  { href: '#members', label: 'MEMBERS' },
  { href: '#apply', label: 'APPLY' },
] as const;

function PortraitFrame({
  photoUrl,
  initials,
  name,
  caption,
}: {
  photoUrl: string;
  initials: string;
  name: string;
  caption: string;
}) {
  return (
    <div className="relative aspect-[4/5] w-full bg-[#f4f4f5] border border-[#e4e4e7] overflow-hidden flex items-center justify-center">
      {photoUrl ? (
        <img
          src={photoUrl}
          alt={name}
          className="h-full w-full object-cover object-top"
        />
      ) : (
        <div
          className="h-full w-full flex flex-col items-center justify-center gap-3 text-[#71717a]"
          style={{
            backgroundImage:
              'linear-gradient(#e4e4e7 1px, transparent 1px), linear-gradient(90deg, #e4e4e7 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        >
          <span className="h-20 w-20 bg-[#09090b] text-white flex items-center justify-center font-mono text-xl font-medium tracking-wider">
            {initials}
          </span>
          <span className="font-mono text-[10px] tracking-[0.08em] bg-white px-2.5 py-1 border border-[#e4e4e7]">
            {caption}
          </span>
        </div>
      )}
    </div>
  );
}

export const LandingPage: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeDiv, setActiveDiv] = useState<(typeof MEMBER_DIVISIONS)[number]>('ALL');
  const [memberQuery, setMemberQuery] = useState('');

  // Inline Apply to Join form state
  const { data: drivesRes, isLoading: loadingDrives } = usePublicOpenDrives();
  const { data: portalStatus } = usePublicPortalStatus();
  const { mutate: submitApp, isPending: isSubmitting } = useSubmitCandidateApplication();

  const drives: PublicRecruitmentDrive[] = Array.isArray(drivesRes)
    ? drivesRes
    : Array.isArray((drivesRes as any)?.data)
      ? (drivesRes as any).data
      : [];

  const openDrives = drives.filter((d) => d.canApply !== false && d.phase !== 'ASSESSMENT');
  const hasScheduledExam =
    portalStatus?.hasScheduledExam ||
    drives.some((d) => d.phase === 'ASSESSMENT' || d.hasScheduledExam);

  const [selectedDriveId, setSelectedDriveId] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [branchYear, setBranchYear] = useState('');
  const [track, setTrack] = useState('Frontend');
  const [skillsInput, setSkillsInput] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeFile, setResumeFile] = useState<{
    filename: string;
    mimeType: string;
    base64Data: string;
    sizeKb: number;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmitApplicationResponse | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeDrive =
    openDrives.find((d) => d.id === selectedDriveId) || openDrives[0] || null;

  const filteredMembers = SDC_MEMBERS.filter((m) => {
    const divOk = activeDiv === 'ALL' || m.division === activeDiv;
    const q = memberQuery.trim().toLowerCase();
    const qOk =
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.role.toLowerCase().includes(q) ||
      m.id.toLowerCase().includes(q);
    return divOk && qOk;
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Resume file must be under 5 MB.');
      return;
    }
    setFormError(null);
    const reader = new FileReader();
    reader.onload = () => {
      setResumeFile({
        filename: file.name,
        mimeType: file.type || 'application/pdf',
        base64Data: String(reader.result || ''),
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
      });
    };
    reader.readAsDataURL(file);
  };

  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!activeDrive) {
      setFormError('No recruitment drive is open right now.');
      return;
    }
    if (!fullName.trim() || !email.trim()) {
      setFormError('Please enter your full name and email address.');
      return;
    }

    const parsedSkills = [
      track,
      ...skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    ].filter((v, i, arr) => arr.indexOf(v) === i);

    submitApp(
      {
        driveId: activeDrive.id,
        payload: {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim() || null,
          coverLetter: coverLetter.trim() || null,
          education: branchYear.trim()
            ? {
                institution: 'RBCET',
                fieldOfStudy: branchYear.trim(),
              }
            : null,
          skills: parsedSkills,
          resume: resumeFile
            ? {
                filename: resumeFile.filename,
                mimeType: resumeFile.mimeType,
                base64Data: resumeFile.base64Data,
              }
            : null,
        },
      },
      {
        onSuccess: (res) => {
          setReceipt(res);
          setFullName('');
          setEmail('');
          setPhone('');
          setBranchYear('');
          setSkillsInput('');
          setCoverLetter('');
          setResumeFile(null);
        },
        onError: (err: any) => {
          setFormError(
            err?.error?.message ||
              err?.response?.data?.error?.message ||
              err?.message ||
              'Could not submit your application. Please try again.',
          );
        },
      },
    );
  };

  return (
    <div className="min-h-dvh w-full bg-white text-[#09090b] antialiased selection:bg-[#09090b] selection:text-white">
      {/* ================================================================== */}
      {/* 1. NAVBAR                                                          */}
      {/* ================================================================== */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-sm border-b border-[#e4e4e7]">
        <div className="w-full h-14 flex items-center justify-between">
          <Link
            to="/"
            className="h-full px-5 sm:px-8 lg:px-10 flex items-center border-r border-[#e4e4e7] shrink-0"
          >
            <BrandMark size="sm" subtitle="SDC · RBCET" />
          </Link>

          <nav className="hidden lg:flex items-center h-full flex-1 px-8 gap-8">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="font-mono text-[11px] tracking-[0.08em] text-[#71717a] hover:text-[#09090b] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center h-full shrink-0">
            <a
              href="#apply"
              className="h-full px-6 flex items-center border-l border-[#e4e4e7] font-mono text-[11px] tracking-[0.06em] text-[#09090b] hover:bg-[#f4f4f5] transition-colors"
            >
              APPLY TO JOIN
            </a>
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
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="block px-5 py-3.5 font-mono text-xs tracking-[0.06em] text-[#09090b]"
              >
                {item.label}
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
        {/* ================================================================ */}
        {/* 2. HERO SECTION                                                  */}
        {/* ================================================================ */}
        <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[#e4e4e7]">
          <div className="lg:col-span-8 px-6 sm:px-10 lg:px-14 py-14 sm:py-20 lg:py-24 flex flex-col justify-between gap-10 border-b lg:border-b-0 lg:border-r border-[#e4e4e7]">
            <p className="font-mono text-[11px] tracking-[0.1em] text-[#1d4ed8]">
              SOFTWARE DEVELOPMENT CELL · RBCET
            </p>

            <div className="space-y-6">
              <h1 className="text-[clamp(2.75rem,7.2vw,5.8rem)] font-medium tracking-[-0.045em] leading-[0.94] text-[#09090b]">
                Collaborators
              </h1>
              <p className="text-base sm:text-lg text-[#52525b] max-w-xl leading-relaxed">
                The student engineering cell at RBCET operating under Nucleus Cell and RBMI Group
                of Institutions. Building real software in mentored project squads.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#apply"
                className="inline-flex h-11 items-center gap-2 bg-[#09090b] text-white px-6 font-mono text-xs tracking-[0.06em] hover:bg-[#1d4ed8] transition-colors"
              >
                APPLY TO JOIN
                <ArrowDown className="w-3.5 h-3.5" />
              </a>
              <Link
                to="/login"
                className="inline-flex h-11 items-center gap-2 border border-[#09090b] text-[#09090b] px-6 font-mono text-xs tracking-[0.06em] hover:bg-[#f4f4f5] transition-colors"
              >
                MEMBER LOGIN
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <aside className="lg:col-span-4 bg-[#fafafa] flex flex-col justify-between divide-y divide-[#e4e4e7]">
            <div className="p-6 sm:p-10 space-y-5 font-mono text-[11px] tracking-[0.05em]">
              <div className="flex items-center justify-between">
                <span className="text-[#71717a]">UNIT</span>
                <span className="text-[#09090b]">SDC</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#71717a]">INSTITUTE</span>
                <span className="text-[#09090b]">RBCET</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#71717a]">PARENT SOCIETY</span>
                <span className="text-[#09090b]">NUCLEUS CELL</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#71717a]">INTAKE</span>
                <span className={openDrives.length > 0 ? 'text-[#1d4ed8] font-semibold' : 'text-[#09090b]'}>
                  {loadingDrives ? 'CHECKING…' : openDrives.length > 0 ? 'OPEN' : 'CLOSED'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#71717a]">MEMBERS LISTED</span>
                <span className="text-[#09090b] tabular-nums">{SDC_MEMBERS.length}</span>
              </div>
            </div>

            <Link
              to="/exam-portal"
              className="group p-6 sm:p-10 flex items-center justify-between gap-4 hover:bg-[#09090b] hover:text-white transition-colors mt-auto"
            >
              <div className="space-y-1">
                <p className="font-mono text-[10px] tracking-[0.08em] text-[#71717a] group-hover:text-white/60">
                  {hasScheduledExam ? 'EXAM SCHEDULED' : 'ASSESSMENT PORTAL'}
                </p>
                <p className="text-base font-medium">Open Exam Portal</p>
              </div>
              <ArrowUpRight className="w-5 h-5 shrink-0" />
            </Link>
          </aside>
        </section>

        {/* ================================================================ */}
        {/* 3. HEAD OF SOFTWARE DEVELOPMENT CELL                             */}
        {/* ================================================================ */}
        <section id="head" className="border-b border-[#e4e4e7]">
          <div className="px-6 sm:px-10 lg:px-14 py-5 border-b border-[#e4e4e7] flex items-center justify-between">
            <h2 className="font-mono text-xs tracking-[0.08em] text-[#09090b]">
              01 / HEAD OF SOFTWARE DEVELOPMENT CELL
            </h2>
            <span className="font-mono text-[11px] text-[#71717a]">LEADERSHIP</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12 px-6 sm:px-10 lg:px-14 py-12 sm:py-16">
            <div className="lg:col-span-4 max-w-sm w-full">
              <PortraitFrame
                photoUrl={HEAD_OF_SDC.photoUrl}
                initials={HEAD_OF_SDC.initials}
                name={HEAD_OF_SDC.name}
                caption="HEAD OF SDC"
              />
            </div>

            <div className="lg:col-span-8 max-w-2xl space-y-5">
              <div className="space-y-1.5">
                <p className="font-mono text-[11px] tracking-[0.06em] text-[#1d4ed8]">
                  {HEAD_OF_SDC.role.toUpperCase()}
                </p>
                <h3 className="text-3xl sm:text-4xl font-medium tracking-[-0.03em] text-[#09090b]">
                  {HEAD_OF_SDC.name}
                </h3>
                <p className="text-sm text-[#71717a]">{HEAD_OF_SDC.department}</p>
              </div>

              <p className="text-base text-[#3f3f46] leading-relaxed">{HEAD_OF_SDC.bio}</p>

              <div className="pt-4 border-t border-[#e4e4e7] flex flex-wrap items-center gap-6 font-mono text-xs">
                <a
                  href={`mailto:${HEAD_OF_SDC.email}`}
                  className="text-[#09090b] hover:text-[#1d4ed8] transition-colors"
                >
                  {HEAD_OF_SDC.email}
                </a>
                {HEAD_OF_SDC.github && (
                  <a
                    href={HEAD_OF_SDC.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#71717a] hover:text-[#09090b] transition-colors"
                  >
                    GITHUB <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 4. FOUNDER OF SOFTWARE DEVELOPMENT CELL (Alternating Layout)     */}
        {/* ================================================================ */}
        <section id="founder" className="border-b border-[#e4e4e7] bg-[#fafafa]">
          <div className="px-6 sm:px-10 lg:px-14 py-5 border-b border-[#e4e4e7] flex items-center justify-between">
            <h2 className="font-mono text-xs tracking-[0.08em] text-[#09090b]">
              02 / FOUNDER OF SOFTWARE DEVELOPMENT CELL
            </h2>
            <span className="font-mono text-[11px] text-[#71717a]">{FOUNDER_OF_SDC.term}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12 px-6 sm:px-10 lg:px-14 py-12 sm:py-16">
            <div className="lg:col-span-8 max-w-2xl space-y-5 order-2 lg:order-1">
              <div className="space-y-1.5">
                <p className="font-mono text-[11px] tracking-[0.06em] text-[#1d4ed8]">
                  {FOUNDER_OF_SDC.role.toUpperCase()}
                </p>
                <h3 className="text-3xl sm:text-4xl font-medium tracking-[-0.03em] text-[#09090b]">
                  {FOUNDER_OF_SDC.name}
                </h3>
                <p className="text-sm text-[#71717a]">{FOUNDER_OF_SDC.department}</p>
              </div>

              <p className="text-base text-[#3f3f46] leading-relaxed">{FOUNDER_OF_SDC.bio}</p>

              <div className="pt-4 border-t border-[#e4e4e7] flex flex-wrap items-center gap-6 font-mono text-xs">
                <a
                  href={`mailto:${FOUNDER_OF_SDC.email}`}
                  className="text-[#09090b] hover:text-[#1d4ed8] transition-colors"
                >
                  {FOUNDER_OF_SDC.email}
                </a>
                {FOUNDER_OF_SDC.github && (
                  <a
                    href={FOUNDER_OF_SDC.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#71717a] hover:text-[#09090b] transition-colors"
                  >
                    GITHUB <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>

            <div className="lg:col-span-4 max-w-sm w-full lg:ml-auto order-1 lg:order-2">
              <PortraitFrame
                photoUrl={FOUNDER_OF_SDC.photoUrl}
                initials={FOUNDER_OF_SDC.initials}
                name={FOUNDER_OF_SDC.name}
                caption="FOUNDER · SDC"
              />
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* 5. MEMBERS OF SOFTWARE DEVELOPMENT CELL                          */}
        {/* ================================================================ */}
        <section id="members" className="border-b border-[#e4e4e7]">
          <div className="px-6 sm:px-10 lg:px-14 py-5 border-b border-[#e4e4e7] flex items-center justify-between">
            <h2 className="font-mono text-xs tracking-[0.08em] text-[#09090b]">
              03 / MEMBERS OF SOFTWARE DEVELOPMENT CELL
            </h2>
            <span className="font-mono text-[11px] text-[#71717a] tabular-nums">
              {filteredMembers.length} OF {SDC_MEMBERS.length}
            </span>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-[#e4e4e7]">
            <div className="flex flex-wrap items-center divide-x divide-[#e4e4e7] border-b md:border-b-0 border-[#e4e4e7]">
              {MEMBER_DIVISIONS.map((div) => (
                <button
                  key={div}
                  type="button"
                  onClick={() => setActiveDiv(div)}
                  className={`px-5 py-3.5 font-mono text-[11px] tracking-[0.06em] transition-colors cursor-pointer ${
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
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
                placeholder="Search members…"
                className="w-full h-11 bg-transparent pl-10 pr-4 font-mono text-xs text-[#09090b] placeholder:text-[#a1a1aa] focus:outline-none focus:bg-[#fafafa]"
              />
            </div>
          </div>

          {/* Flush 4-Column Member Grid */}
          {filteredMembers.length === 0 ? (
            <div className="py-14 text-center font-mono text-xs text-[#71717a]">
              NO MEMBERS MATCH THIS FILTER.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              {filteredMembers.map((m) => (
                <article
                  key={m.id}
                  className="p-6 sm:p-7 border-b border-r border-[#e4e4e7] flex flex-col justify-between gap-7 hover:bg-[#fafafa] transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <span className="h-11 w-11 bg-[#09090b] text-white flex items-center justify-center font-mono text-xs font-medium">
                      {m.initials}
                    </span>
                    <span className="font-mono text-[10px] tracking-[0.06em] text-[#71717a]">
                      {m.id}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-base font-medium tracking-[-0.015em] text-[#09090b]">
                      {m.name}
                    </h3>
                    <p className="text-xs text-[#52525b]">{m.role}</p>
                    <p className="font-mono text-[10px] tracking-[0.06em] text-[#1d4ed8] pt-1">
                      {m.division}
                    </p>
                  </div>

                  {m.github && (
                    <a
                      href={m.github}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-between pt-3 border-t border-[#e4e4e7] font-mono text-[10px] tracking-[0.06em] text-[#52525b] hover:text-[#09090b] transition-colors"
                    >
                      <span>GITHUB</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        {/* ================================================================ */}
        {/* 6. APPLY TO JOIN FORM                                            */}
        {/* ================================================================ */}
        <section id="apply" className="border-b border-[#e4e4e7] bg-[#fafafa]">
          <div className="px-6 sm:px-10 lg:px-14 py-5 border-b border-[#e4e4e7] flex items-center justify-between">
            <h2 className="font-mono text-xs tracking-[0.08em] text-[#09090b]">
              04 / APPLY TO JOIN
            </h2>
            <span
              className={`font-mono text-[11px] ${
                openDrives.length > 0 ? 'text-[#1d4ed8] font-semibold' : 'text-[#71717a]'
              }`}
            >
              {loadingDrives
                ? 'CHECKING…'
                : openDrives.length > 0
                  ? `${openDrives.length} OPEN DRIVE${openDrives.length === 1 ? '' : 'S'}`
                  : 'INTAKE CLOSED'}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Info Rail */}
            <div className="lg:col-span-4 px-6 sm:px-10 lg:px-14 py-10 sm:py-14 border-b lg:border-b-0 lg:border-r border-[#e4e4e7] space-y-6">
              <div className="space-y-3">
                <h3 className="text-3xl font-medium tracking-[-0.03em] text-[#09090b] leading-tight">
                  Apply to join SDC
                </h3>
                <p className="text-sm text-[#52525b] leading-relaxed">
                  Fill out this form to apply for the current cohort. Shortlisted applicants receive
                  an exam passkey by email.
                </p>
              </div>

              {activeDrive ? (
                <div className="border border-[#e4e4e7] bg-white p-5 space-y-2">
                  <p className="font-mono text-[10px] tracking-[0.08em] text-[#1d4ed8]">
                    ACTIVE DRIVE
                  </p>
                  <p className="text-sm font-medium text-[#09090b]">{activeDrive.name}</p>
                  {activeDrive.closes_at && (
                    <p className="font-mono text-[11px] text-[#71717a]">
                      CLOSES {new Date(activeDrive.closes_at).toLocaleDateString()}
                    </p>
                  )}
                </div>
              ) : (
                <div className="border border-[#e4e4e7] bg-white p-5 space-y-1.5">
                  <p className="font-mono text-[10px] tracking-[0.08em] text-[#71717a]">
                    STATUS
                  </p>
                  <p className="text-sm font-medium text-[#09090b]">
                    Applications are currently closed.
                  </p>
                  <p className="text-xs text-[#71717a]">
                    The form enables automatically when an administrator opens a new drive.
                  </p>
                </div>
              )}

              <ol className="space-y-2 font-mono text-[11px] text-[#52525b] pt-2">
                <li>01 · Submit your application &amp; resume</li>
                <li>02 · Take the passkey assessment</li>
                <li>03 · Complete mentor interview</li>
              </ol>
            </div>

            {/* Right Form Area */}
            <div className="lg:col-span-8 px-6 sm:px-10 lg:px-14 py-10 sm:py-14 bg-white">
              {receipt ? (
                <div className="max-w-lg space-y-4 border border-[#e4e4e7] p-8">
                  <div className="flex items-center gap-2 text-[#15803d]">
                    <CheckCircle2 className="w-5 h-5" />
                    <span className="font-mono text-xs tracking-[0.06em]">
                      APPLICATION SUBMITTED
                    </span>
                  </div>
                  <h4 className="text-2xl font-medium tracking-[-0.025em] text-[#09090b]">
                    Thank you, {receipt.candidateName}.
                  </h4>
                  <p className="text-sm text-[#52525b] leading-relaxed">
                    Your application for <strong>{receipt.driveName}</strong> has been received. We
                    will notify you at <span className="font-mono">{receipt.email}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setReceipt(null)}
                    className="h-10 px-5 border border-[#09090b] font-mono text-xs text-[#09090b] hover:bg-[#09090b] hover:text-white transition-colors cursor-pointer"
                  >
                    SUBMIT ANOTHER
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplySubmit} className="max-w-2xl space-y-5">
                  {formError && (
                    <div className="border border-rose-300 bg-rose-50 px-4 py-3 flex items-start gap-2.5 text-rose-800 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {openDrives.length > 1 && (
                    <div className="space-y-1.5">
                      <label className="block font-mono text-[10px] tracking-[0.08em] text-[#71717a]">
                        SELECT DRIVE
                      </label>
                      <select
                        value={activeDrive?.id || ''}
                        onChange={(e) => setSelectedDriveId(e.target.value)}
                        className="h-11 w-full border border-[#d4d4d8] bg-white px-3.5 text-sm text-[#09090b] focus:border-[#09090b] focus:outline-none"
                      >
                        {openDrives.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block font-mono text-[10px] tracking-[0.08em] text-[#71717a]">
                        FULL NAME *
                      </label>
                      <input
                        type="text"
                        required
                        disabled={!activeDrive}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your full name"
                        className="h-11 w-full border border-[#d4d4d8] bg-white px-3.5 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-[#09090b] focus:outline-none disabled:bg-[#f4f4f5] disabled:text-[#a1a1aa]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-mono text-[10px] tracking-[0.08em] text-[#71717a]">
                        EMAIL *
                      </label>
                      <input
                        type="email"
                        required
                        disabled={!activeDrive}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="h-11 w-full border border-[#d4d4d8] bg-white px-3.5 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-[#09090b] focus:outline-none disabled:bg-[#f4f4f5] disabled:text-[#a1a1aa]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-mono text-[10px] tracking-[0.08em] text-[#71717a]">
                        PHONE
                      </label>
                      <input
                        type="tel"
                        disabled={!activeDrive}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="h-11 w-full border border-[#d4d4d8] bg-white px-3.5 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-[#09090b] focus:outline-none disabled:bg-[#f4f4f5] disabled:text-[#a1a1aa]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-mono text-[10px] tracking-[0.08em] text-[#71717a]">
                        BRANCH &amp; YEAR
                      </label>
                      <input
                        type="text"
                        disabled={!activeDrive}
                        value={branchYear}
                        onChange={(e) => setBranchYear(e.target.value)}
                        placeholder="B.Tech CSE, 2nd Year"
                        className="h-11 w-full border border-[#d4d4d8] bg-white px-3.5 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-[#09090b] focus:outline-none disabled:bg-[#f4f4f5] disabled:text-[#a1a1aa]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-mono text-[10px] tracking-[0.08em] text-[#71717a]">
                        PREFERRED TRACK
                      </label>
                      <select
                        disabled={!activeDrive}
                        value={track}
                        onChange={(e) => setTrack(e.target.value)}
                        className="h-11 w-full border border-[#d4d4d8] bg-white px-3.5 text-sm text-[#09090b] focus:border-[#09090b] focus:outline-none disabled:bg-[#f4f4f5] disabled:text-[#a1a1aa]"
                      >
                        <option value="Frontend">Frontend</option>
                        <option value="Backend">Backend</option>
                        <option value="Full Stack">Full Stack</option>
                        <option value="UI/UX">UI/UX</option>
                        <option value="DevOps">DevOps</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-mono text-[10px] tracking-[0.08em] text-[#71717a]">
                        SKILLS (COMMA SEPARATED)
                      </label>
                      <input
                        type="text"
                        disabled={!activeDrive}
                        value={skillsInput}
                        onChange={(e) => setSkillsInput(e.target.value)}
                        placeholder="React, TypeScript, Node.js"
                        className="h-11 w-full border border-[#d4d4d8] bg-white px-3.5 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-[#09090b] focus:outline-none disabled:bg-[#f4f4f5] disabled:text-[#a1a1aa]"
                      />
                    </div>
                  </div>

                  {/* Resume Upload */}
                  <div className="space-y-1.5">
                    <label className="block font-mono text-[10px] tracking-[0.08em] text-[#71717a]">
                      RESUME (PDF, MAX 5 MB)
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={handleFileChange}
                      className="hidden"
                      disabled={!activeDrive}
                    />
                    <div className="flex flex-wrap items-center gap-3 border border-dashed border-[#d4d4d8] px-4 py-3.5">
                      <button
                        type="button"
                        disabled={!activeDrive}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex h-9 items-center gap-2 border border-[#09090b] px-4 font-mono text-[11px] text-[#09090b] hover:bg-[#09090b] hover:text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        UPLOAD FILE
                      </button>
                      {resumeFile ? (
                        <span className="inline-flex items-center gap-2 text-xs text-[#09090b]">
                          <FileText className="w-4 h-4 text-[#71717a]" />
                          {resumeFile.filename} ({resumeFile.sizeKb} KB)
                          <button
                            type="button"
                            onClick={() => setResumeFile(null)}
                            className="text-[#71717a] hover:text-[#09090b] cursor-pointer"
                            aria-label="Remove resume"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ) : (
                        <span className="text-xs text-[#71717a]">No file chosen</span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block font-mono text-[10px] tracking-[0.08em] text-[#71717a]">
                      SHORT NOTE / WHY JOIN?
                    </label>
                    <textarea
                      rows={3}
                      disabled={!activeDrive}
                      value={coverLetter}
                      onChange={(e) => setCoverLetter(e.target.value)}
                      placeholder="Briefly share your projects or GitHub link."
                      className="w-full border border-[#d4d4d8] bg-white p-3.5 text-sm text-[#09090b] placeholder:text-[#a1a1aa] focus:border-[#09090b] focus:outline-none disabled:bg-[#f4f4f5] disabled:text-[#a1a1aa]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={!activeDrive || isSubmitting}
                    className="h-11 px-7 bg-[#09090b] hover:bg-[#1d4ed8] text-white font-mono text-xs tracking-[0.06em] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? 'SUBMITTING…' : activeDrive ? 'SUBMIT APPLICATION' : 'INTAKE CLOSED'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* ================================================================== */}
      {/* 7. FOOTER                                                          */}
      {/* ================================================================== */}
      <footer className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#e4e4e7] font-mono text-[11px] text-[#71717a]">
        <div className="px-6 sm:px-10 lg:px-14 py-6">© 2026 COLLABORATORS</div>
        <div className="px-6 sm:px-10 lg:px-14 py-6">SDC · RBCET · RBMI</div>
        <div className="px-6 sm:px-10 lg:px-14 py-6 flex items-center sm:justify-end gap-6">
          <Link to="/exam-portal" className="hover:text-[#09090b] transition-colors">
            EXAM PORTAL
          </Link>
          <Link to="/login" className="hover:text-[#09090b] transition-colors">
            SIGN IN ↗
          </Link>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
