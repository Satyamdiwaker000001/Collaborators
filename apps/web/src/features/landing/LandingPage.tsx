import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { syncThemeForRoute } from '@/stores/themeStore';
import { useAuthStore } from '@/features/auth/authStore';
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  Github,
  Linkedin,
  Mail,
  Menu,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { BrandMark } from '@/components/shared/BrandMark';
import { usePublicMembers, type PublicMember } from '@/services/api/publicMembersService';
import { usePublicProjects, type PublicProject } from '@/services/api/publicProjectsService';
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
  initials: 'HS',
  photoUrl: '' as string, // e.g. '/team/head.jpg'
  name: 'Dr. Head of SDC',
  role: 'Head of Software Development Cell',
  department: 'Computer Science & Engineering · RBCET',
  email: 'head.sdc@collaborators.org',
  bio: 'Leads the cell’s engineering curriculum, mentor allocation, and institutional software initiatives. Oversees quality standards across active student project squads.',
  github: 'https://github.com/Satyamdiwaker000001/Collaborators',
};

const FOUNDERS_OF_SDC = [
  {
    initials: 'AY',
    photoUrl:
      'https://frfzucbqqeyngpywxgot.supabase.co/storage/v1/object/public/public-photos/founders/Ayush.jpg',
    name: 'Ayush',
    role: 'Co-Founder & Lead Architect',
    term: 'Cohort 2022–26',
    github: 'https://github.com/Satyamdiwaker000001',
  },
  {
    initials: 'TU',
    photoUrl:
      'https://frfzucbqqeyngpywxgot.supabase.co/storage/v1/object/public/public-photos/founders/Tushar.jpg',
    name: 'Tushar',
    role: 'Co-Founder & Engineering Lead',
    term: 'Cohort 2022–26',
    github: 'https://github.com',
  },
  {
    initials: 'F3',
    photoUrl: '' as string, // e.g. '/team/founder-3.jpg'
    name: 'Founder Three',
    role: 'Co-Founder & Product Lead',
    term: 'Cohort 2022–26',
    github: 'https://github.com',
  },
  {
    initials: 'F4',
    photoUrl: '' as string, // e.g. '/team/founder-4.jpg'
    name: 'Founder Four',
    role: 'Co-Founder & Operations Lead',
    term: 'Cohort 2022–26',
    github: 'https://github.com',
  },
] as const;

const MEMBER_FILTERS = ['All', 'Active', 'Inactive', 'Mentor', 'Developer'] as const;

function openSdcApplicationPdf(params: {
  candidateName: string;
  branchYear: string;
  driveName: string;
  about: string;
  resumeFilename: string;
  submittedAt: string;
}) {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const win = window.open('', '_blank', 'width=860,height=1080');
  if (!win) return;
  const refId = `SDC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const collabLogoUrl = `${window.location.origin}/logo-light.svg`;
  const rbcetLogoUrl =
    'https://frfzucbqqeyngpywxgot.supabase.co/storage/v1/object/public/public-photos/organizations/RBCET.jpg';
  const sdcLogoUrl =
    'https://frfzucbqqeyngpywxgot.supabase.co/storage/v1/object/public/public-photos/organizations/sdc_logo.png';
  const nameParts = params.candidateName.trim().split(/\s+/);
  const firstLine = nameParts[0] || params.candidateName;
  const secondLine = nameParts.slice(1).join(' ');

  win.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${esc(params.candidateName)} — SDC Application Resume</title>
  <style>
    @page { size: A4; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Inter', Arial, sans-serif;
      color: #111111;
      background: #ffffff;
      font-size: 9.8pt;
      line-height: 1.45;
      max-width: 780px;
      margin: 0 auto;
      padding: 14mm 15mm;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .header {
      display: grid;
      grid-template-columns: 1.25fr 1fr;
      gap: 24px;
      align-items: center;
      padding-bottom: 20px;
      border-bottom: 1px solid #d4d4d4;
    }
    .eyebrow {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 8.5pt;
      font-weight: 600;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #333333;
      margin-bottom: 10px;
    }
    .eyebrow::after {
      content: '';
      display: inline-block;
      width: 38px;
      height: 1px;
      background: #111111;
    }
    .name {
      font-size: 30pt;
      font-weight: 800;
      letter-spacing: -0.04em;
      line-height: 0.98;
      color: #000000;
    }
    .role {
      margin-top: 10px;
      font-size: 8.2pt;
      font-weight: 600;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #333333;
    }
    .contact {
      border-left: 1px solid #111111;
      padding-left: 20px;
      font-size: 8.8pt;
      color: #222222;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .contact-row {
      display: flex;
      align-items: center;
      gap: 8px;
      word-break: break-word;
    }
    .logos {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
    }
    .logos img {
      height: 28px;
      width: 28px;
      object-fit: contain;
      border-radius: 6px;
      border: 1px solid #e5e5e5;
      padding: 2px;
      background: #fff;
    }
    .band {
      display: grid;
      grid-template-columns: 145px 1fr;
      gap: 20px;
      padding: 18px 0;
      border-bottom: 1px solid #d4d4d4;
    }
    .band-label {
      font-size: 9.5pt;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #000000;
    }
    .band-label::after {
      content: '';
      display: block;
      width: 18px;
      height: 2px;
      background: #111111;
      margin-top: 6px;
    }
    .summary {
      font-size: 9.6pt;
      line-height: 1.58;
      color: #1a1a1a;
    }
    .kv-grid {
      display: grid;
      grid-template-columns: 130px 1fr;
      row-gap: 6px;
      font-size: 9.3pt;
    }
    .kv-k { font-weight: 700; color: #000000; }
    .kv-v { color: #262626; }
    .edu-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
    }
    .edu-title { font-size: 9.8pt; font-weight: 700; color: #000000; }
    .edu-date { font-size: 8.8pt; color: #333333; white-space: nowrap; }
    .edu-sub { font-size: 9pt; color: #444444; margin-top: 2px; }
    .split {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0;
      padding-top: 18px;
    }
    .split-col:first-child {
      padding-right: 22px;
      border-right: 1px solid #111111;
    }
    .split-col:last-child {
      padding-left: 22px;
    }
    .split h3 {
      font-size: 9.5pt;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      margin-bottom: 10px;
    }
    .split ul {
      padding-left: 16px;
      font-size: 9pt;
      color: #222222;
    }
    .split li {
      margin-bottom: 5px;
      line-height: 1.45;
    }
    .footer {
      margin-top: 28px;
      padding-top: 10px;
      border-top: 1px solid #e5e5e5;
      font-size: 7.8pt;
      color: #666666;
      display: flex;
      justify-content: space-between;
    }
    @media print { body { padding: 14mm 15mm; } }
  </style>
</head>
<body>
  <header class="header">
    <div>
      <div class="eyebrow">SDC Resume</div>
      <div class="name">${esc(firstLine)}${secondLine ? `<br/>${esc(secondLine)}` : ''}</div>
      <div class="role">${esc(params.branchYear || 'Engineering Student')} &nbsp;|&nbsp; Software Development Cell</div>
    </div>
    <div class="contact">
      <div class="logos">
        <img src="${rbcetLogoUrl}" alt="RBCET" />
        <img src="${sdcLogoUrl}" alt="SDC" />
        <img src="${collabLogoUrl}" alt="Collaborators" />
      </div>
      <div class="contact-row"><strong>Ref:</strong> ${refId}</div>
      <div class="contact-row"><strong>Drive:</strong> ${esc(params.driveName)}</div>
      <div class="contact-row"><strong>Date:</strong> ${esc(params.submittedAt)}</div>
      <div class="contact-row"><strong>Campus:</strong> RBCET, RBMI Group</div>
      <div class="contact-row"><strong>File:</strong> ${esc(params.resumeFilename || 'Uploaded_Resume.pdf')}</div>
    </div>
  </header>

  <section class="band">
    <div class="band-label">About</div>
    <p class="summary">${esc(params.about || 'Computer Science undergraduate passionate about building scalable web applications and contributing to mentored engineering squads.')}</p>
  </section>

  <section class="band">
    <div class="band-label">Education</div>
    <div>
      <div class="edu-row">
        <span class="edu-title">Rakshpal Bahadur College of Engineering &amp; Technology (RBCET)</span>
        <span class="edu-date">${esc(params.branchYear || 'Current')}</span>
      </div>
      <div class="edu-sub">RBMI Group of Institutions &middot; Nucleus Cell &middot; Software Development Cell</div>
    </div>
  </section>

  <section class="band">
    <div class="band-label">Application</div>
    <div class="kv-grid">
      <div class="kv-k">Drive</div><div class="kv-v">${esc(params.driveName)}</div>
      <div class="kv-k">Reference ID</div><div class="kv-v">${refId}</div>
      <div class="kv-k">Submitted On</div><div class="kv-v">${esc(params.submittedAt)}</div>
      <div class="kv-k">Attached Resume</div><div class="kv-v">${esc(params.resumeFilename || 'Uploaded_Resume.pdf')}</div>
    </div>
  </section>

  <section class="split">
    <div class="split-col">
      <h3>Mandatory Documents</h3>
      <ul>
        <li>Printed copy of this <strong>SDC Resume</strong> (${refId}).</li>
        <li>Original uploaded <strong>Resume</strong> (${esc(params.resumeFilename || 'PDF')}).</li>
      </ul>
    </div>
    <div class="split-col">
      <h3>Verification Note</h3>
      <ul>
        <li>Carry both documents for assessment and interview check-in.</li>
        <li>Additional profile details are verified directly from your attached resume.</li>
      </ul>
    </div>
  </section>

  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`);
  win.document.close();
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function slugifyName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const ORGANIZATIONS = [
  {
    code: 'RBMI',
    logoUrl: '/organizations/RBMI.svg',
    tier: 'Parent Group',
    name: 'RBMI Group of Institutions',
    summary:
      'Academic group overseeing degree programs, faculty governance, and institutional initiatives.',
  },
  {
    code: 'RBCET',
    logoUrl:
      'https://frfzucbqqeyngpywxgot.supabase.co/storage/v1/object/public/public-photos/organizations/RBCET.jpg',
    tier: 'Engineering Institute',
    name: 'RBCET',
    summary:
      'Campus housing computer science labs, faculty mentors, and student engineering teams.',
  },
  {
    code: 'NC',
    logoUrl: '',
    tier: 'Technical Society',
    name: 'Nucleus Cell',
    summary:
      'Central student society coordinating technical cells, reviews, and recruitment cycles.',
  },
  {
    code: 'SDC',
    logoUrl:
      'https://frfzucbqqeyngpywxgot.supabase.co/storage/v1/object/public/public-photos/organizations/sdc_logo.png',
    tier: 'Engineering Unit',
    name: 'Software Development Cell',
    summary:
      'Student unit maintaining Collaborators and delivering internal software with mentor oversight.',
  },
] as const;

const NAV_LINKS = [
  { href: '#organizations', label: 'Organizations' },
  { href: '#head', label: 'Head' },
  { href: '#founders', label: 'Founders' },
  { href: '#members', label: 'Members' },
  { href: '#projects', label: 'Projects' },
  { href: '#apply', label: 'Apply' },
] as const;

function PortraitCard({
  photoUrl,
  initials,
  name,
  badge,
  tone = 'dark',
}: {
  photoUrl: string;
  initials: string;
  name: string;
  badge: string;
  tone?: 'dark' | 'emerald';
}) {
  const gradBg =
    tone === 'emerald'
      ? 'bg-gradient-to-br from-[#e7efe9] via-[#f2f6f3] to-[#dde7e0]'
      : 'bg-gradient-to-br from-[#ecece7] via-[#f5f5f2] to-[#e2e2dc]';

  return (
    <div
      className={`relative aspect-[4/5] w-full rounded-[28px] overflow-hidden shadow-[0_18px_45px_-22px_rgba(17,17,17,0.18)] ${gradBg}`}
    >
      {photoUrl ? (
        <img src={photoUrl} alt={name} className="h-full w-full object-cover object-top" />
      ) : (
        <div className="h-full w-full flex flex-col items-center justify-center gap-4 p-6">
          <div className="h-24 w-24 rounded-full bg-[#111111] text-white flex items-center justify-center text-2xl font-medium tracking-tight shadow-md">
            {initials}
          </div>
          <span className="rounded-full bg-white/90 backdrop-blur-xs px-3.5 py-1 text-xs font-medium text-[#111111] shadow-xs">
            {badge}
          </span>
        </div>
      )}
    </div>
  );
}

const inputCls =
  'h-11 w-full rounded-xl border border-black/[0.08] bg-[#f7f7f5] px-3.5 text-sm text-[#111111] placeholder:text-[#9a9a94] focus:bg-white focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10 transition-all disabled:opacity-50 disabled:cursor-not-allowed';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuthStore();
  const [menuOpen, setMenuOpen] = useState(false);

  // Strict lock: authenticated users stay inside the dashboard until logout or idle timeout
  useEffect(() => {
    if (isAuthenticated && user) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);
  const [highlightedMemberSlug, setHighlightedMemberSlug] = useState<string | null>(null);

  const jumpToMember = (name: string) => {
    const slug = slugifyName(name);
    setActiveFilter('All');
    setMemberQuery('');
    setHighlightedMemberSlug(slug);
    window.setTimeout(() => {
      const el = document.getElementById(`member-${slug}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 40);
    window.setTimeout(() => {
      setHighlightedMemberSlug((prev) => (prev === slug ? null : prev));
    }, 2200);
  };

  useEffect(() => {
    syncThemeForRoute('/');
    return () => {
      syncThemeForRoute(window.location.pathname);
    };
  }, []);
  const [activeFilter, setActiveFilter] = useState<(typeof MEMBER_FILTERS)[number]>('All');
  const [memberQuery, setMemberQuery] = useState('');

  const { data: liveMembers = [], isLoading: loadingMembers } = usePublicMembers();
  const { data: completedProjects = [] } = usePublicProjects();
  const { data: drivesRes, isLoading: loadingDrives } = usePublicOpenDrives();
  const { data: portalStatus } = usePublicPortalStatus();
  const { mutate: submitApp, isPending: isSubmitting } = useSubmitCandidateApplication();

  const drives: PublicRecruitmentDrive[] = Array.isArray(drivesRes)
    ? drivesRes
    : Array.isArray((drivesRes as any)?.data)
      ? (drivesRes as any).data
      : [];

  const openDrives = drives.filter((d) => d.canApply !== false && d.phase !== 'ASSESSMENT');
  const hasLiveDrive = openDrives.length > 0;
  const hasScheduledExam = Boolean(
    portalStatus?.hasScheduledExam ||
      drives.some((d) => d.phase === 'ASSESSMENT' || d.hasScheduledExam),
  );

  const hasCompletedProjects = completedProjects.length > 0;
  const visibleNavLinks = NAV_LINKS.filter(
    (item) =>
      (item.href !== '#apply' || hasLiveDrive) &&
      (item.href !== '#projects' || hasCompletedProjects),
  );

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
  const [receipt, setReceipt] = useState<
    (SubmitApplicationResponse & { branchYear?: string; about?: string; resumeFilename?: string; submittedAt?: string }) | null
  >(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeDrive = openDrives.find((d) => d.id === selectedDriveId) || openDrives[0] || null;

  const filteredMembers = liveMembers.filter((m: PublicMember) => {
    const filterOk =
      activeFilter === 'All' ||
      (activeFilter === 'Active' && m.status === 'ACTIVE') ||
      (activeFilter === 'Inactive' && m.status === 'INACTIVE') ||
      (activeFilter === 'Mentor' && m.role === 'MENTOR') ||
      (activeFilter === 'Developer' && m.role === 'DEVELOPER');
    const q = memberQuery.trim().toLowerCase();
    const qOk =
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.role.toLowerCase().includes(q) ||
      (m.bio && m.bio.toLowerCase().includes(q)) ||
      (m.department && m.department.toLowerCase().includes(q));
    return filterOk && qOk;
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
            ? { institution: 'RBCET', fieldOfStudy: branchYear.trim() }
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
          const snapshot = {
            ...res,
            branchYear: branchYear.trim(),
            about: coverLetter.trim(),
            resumeFilename: resumeFile?.filename || 'Attached',
            submittedAt: new Date().toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            }),
          };
          setReceipt(snapshot);
          openSdcApplicationPdf({
            candidateName: snapshot.candidateName,
            branchYear: snapshot.branchYear,
            driveName: snapshot.driveName,
            about: snapshot.about,
            resumeFilename: snapshot.resumeFilename,
            submittedAt: snapshot.submittedAt,
          });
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
    <div className="min-h-dvh w-full bg-[#fbfbf9] text-[#111111] antialiased flex flex-col">
      {/* 1. NAVBAR */}
      <header className="sticky top-0 z-40 w-full bg-[#fbfbf9]/85 backdrop-blur-md border-b border-black/[0.05]">
        <div className="w-full px-5 sm:px-8 lg:px-14 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex shrink-0">
            <BrandMark size="md" subtitle="SDC · RBCET" />
          </Link>

          <nav className="hidden md:flex items-center gap-1 rounded-full bg-white border border-black/[0.06] px-1.5 py-1 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.06)]">
            {visibleNavLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full px-4 py-1.5 text-xs font-medium text-[#6b6b66] hover:text-[#111111] hover:bg-[#f3f3ef] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            {hasScheduledExam && (
              <Link
                to="/exam-portal"
                className="inline-flex h-9 items-center rounded-full px-4 text-xs font-medium text-[#6b6b66] hover:text-[#111111] hover:bg-black/[0.04] transition-colors"
              >
                Exam Portal
              </Link>
            )}
            <Link
              to="/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#111111] px-5 text-xs font-medium text-white hover:bg-[#27272a] transition-colors shadow-[0_4px_14px_-4px_rgba(17,17,17,0.4)]"
            >
              Sign in
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-full bg-white border border-black/[0.08] text-[#111111] cursor-pointer"
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-black/[0.05] bg-white px-5 py-4 space-y-1.5">
            {visibleNavLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="block rounded-full px-4 py-2 text-sm font-medium text-[#111111] hover:bg-[#f3f3ef]"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-3 flex flex-col gap-2 border-t border-black/[0.06]">
              {hasScheduledExam && (
                <Link
                  to="/exam-portal"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-full border border-black/[0.1] bg-white text-xs font-medium text-[#111111]"
                >
                  Exam Portal
                </Link>
              )}
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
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
        {/* 2. HERO SECTION */}
        <section className="w-full px-5 sm:px-8 lg:px-14 pt-6 sm:pt-8 pb-12 sm:pb-16 bg-[#fbfbf9]">
          <div className="w-full rounded-[36px] bg-gradient-to-br from-[#111111] via-[#131d17] to-[#0f5132] px-7 sm:px-12 lg:px-16 py-12 sm:py-16 lg:py-20 text-white shadow-[0_28px_70px_-32px_rgba(17,17,17,0.4)]">
            {/* Main Display Copy & Actions */}
            <div className="max-w-3xl space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-white/10 border border-white/10 px-3.5 py-1 text-xs font-medium text-white/90">
                  Software Development Cell · RBCET
                </span>
                {hasLiveDrive && (
                  <span className="inline-flex items-center rounded-full bg-[#d1fae5] px-3 py-1 text-xs font-medium text-[#0f5132]">
                    Applications Open
                  </span>
                )}
              </div>

              <h1 className="text-4xl sm:text-6xl lg:text-[68px] font-semibold tracking-[-0.04em] leading-[1.03] text-white">
                Collaborators
              </h1>

              <p className="text-base sm:text-lg text-white/75 leading-relaxed max-w-xl">
                A student engineering cell under Nucleus Cell and RBMI Group of Institutions,
                building real campus software in mentored teams.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {hasLiveDrive && (
                  <a
                    href="#apply"
                    className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-sm font-medium text-[#111111] hover:bg-[#f3f3ef] transition-colors"
                  >
                    Apply to Join
                    <ArrowDown className="w-4 h-4" />
                  </a>
                )}
                <Link
                  to="/login"
                  className={
                    hasLiveDrive
                      ? 'inline-flex h-12 items-center gap-2 rounded-full border border-white/25 bg-white/[0.06] px-7 text-sm font-medium text-white hover:bg-white/15 transition-colors'
                      : 'inline-flex h-12 items-center gap-2 rounded-full bg-white px-7 text-sm font-medium text-[#111111] hover:bg-[#f3f3ef] transition-colors'
                  }
                >
                  Member Login
                  <ArrowRight className="w-4 h-4" />
                </Link>
                {hasScheduledExam && (
                  <Link
                    to="/exam-portal"
                    className="inline-flex h-12 items-center gap-1.5 rounded-full border border-[#bbf7d0]/40 bg-[#0f5132] px-6 text-sm font-medium text-[#ecfdf5] hover:bg-[#14653f] transition-colors"
                  >
                    Exam Portal
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ORGANIZATIONS: RBMI · RBCET · Nucleus Cell · SDC */}
        <section id="organizations" className="w-full px-5 sm:px-8 lg:px-14 py-16 sm:py-20 bg-[#f3f3ef] space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#0f5132]">Institutional Hierarchy</p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#111111]">
                Organizations
              </h2>
            </div>
            <p className="text-sm text-[#6b6b66] max-w-sm">
              From parent institution down to the Software Development Cell.
            </p>
          </div>

          {/* Desktop: Interlocking Chevron Arrow Chain */}
          <div className="hidden lg:flex items-stretch w-full">
            {ORGANIZATIONS.map((org, idx) => {
              const isFirst = idx === 0;
              const isLast = idx === ORGANIZATIONS.length - 1;
              const clipPath = isFirst
                ? 'polygon(0% 0%, calc(100% - 28px) 0%, 100% 50%, calc(100% - 28px) 100%, 0% 100%)'
                : isLast
                  ? 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 28px 50%)'
                  : 'polygon(0% 0%, calc(100% - 28px) 0%, 100% 50%, calc(100% - 28px) 100%, 0% 100%, 28px 50%)';

              const bgColors = [
                'bg-[#111111] text-white',
                'bg-[#232724] text-white',
                'bg-[#145335] text-white',
                'bg-[#0f5132] text-white',
              ];

              return (
                <article
                  key={org.code}
                  style={{ clipPath }}
                  className={`relative flex-1 min-h-[210px] flex flex-col justify-between gap-5 py-7 ${
                    isFirst ? 'pl-8 pr-12 rounded-l-3xl' : isLast ? 'pl-14 pr-8 rounded-r-3xl' : 'pl-14 pr-12'
                  } ${!isFirst ? '-ml-5' : ''} ${bgColors[idx] || bgColors[0]} transition-transform duration-200 hover:-translate-y-0.5`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      {org.logoUrl ? (
                        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm overflow-hidden">
                          <img
                            src={org.logoUrl}
                            alt={`${org.name} logo`}
                            className="h-full w-full object-contain"
                          />
                        </span>
                      ) : (
                        <span className="inline-flex h-11 px-3 items-center justify-center rounded-xl bg-white/15 text-xs font-semibold tracking-wider text-white">
                          {org.code}
                        </span>
                      )}
                      <span className="text-[11px] font-medium text-white/65">
                        0{idx + 1} · {org.tier}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold tracking-[-0.02em] text-white leading-snug">
                      {org.name}
                    </h3>
                  </div>
                  <p className="text-xs text-white/75 leading-relaxed">{org.summary}</p>
                </article>
              );
            })}
          </div>

          {/* Mobile / Tablet: Stacked Connected Cards with Down Arrows */}
          <div className="flex flex-col lg:hidden">
            {ORGANIZATIONS.map((org, idx) => (
              <React.Fragment key={org.code}>
                <article className="rounded-3xl bg-white border border-black/[0.06] p-6 space-y-3 shadow-[0_8px_24px_-16px_rgba(17,17,17,0.12)]">
                  <div className="flex items-center justify-between gap-2">
                    {org.logoUrl ? (
                      <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#f3f3ef] border border-black/[0.06] p-1.5 overflow-hidden">
                        <img
                          src={org.logoUrl}
                          alt={`${org.name} logo`}
                          className="h-full w-full object-contain"
                        />
                      </span>
                    ) : (
                      <span className="inline-flex h-10 px-3.5 items-center justify-center rounded-full bg-[#111111] text-white text-xs font-semibold tracking-wide">
                        {org.code}
                      </span>
                    )}
                    <span className="rounded-full bg-[#f3f3ef] px-2.5 py-0.5 text-[10px] font-medium text-[#6b6b66]">
                      0{idx + 1} · {org.tier}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold tracking-[-0.015em] text-[#111111]">
                    {org.name}
                  </h3>
                  <p className="text-xs text-[#6b6b66] leading-relaxed">{org.summary}</p>
                </article>
                {idx < ORGANIZATIONS.length - 1 && (
                  <div className="flex justify-center py-2 text-[#0f5132]" aria-hidden="true">
                    <ArrowDown className="w-5 h-5" />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </section>

        {/* 3. HEAD OF SOFTWARE DEVELOPMENT CELL */}
        <section id="head" className="w-full px-5 sm:px-8 lg:px-14 py-16 sm:py-24 bg-white">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
            <div className="lg:col-span-5 max-w-md w-full mx-auto lg:mx-0">
              <PortraitCard
                photoUrl={HEAD_OF_SDC.photoUrl}
                initials={HEAD_OF_SDC.initials}
                name={HEAD_OF_SDC.name}
                badge="Head of SDC"
                tone="emerald"
              />
            </div>

            <div className="lg:col-span-7 space-y-5 max-w-2xl">
              <span className="inline-flex items-center rounded-full bg-[#f3f3ef] px-3.5 py-1 text-xs font-medium text-[#6b6b66]">
                Head of Software Development Cell
              </span>
              <h2 className="text-3xl sm:text-5xl font-semibold tracking-[-0.035em] text-[#111111] leading-tight">
                {HEAD_OF_SDC.name}
              </h2>
              <p className="text-sm font-medium text-[#0f5132]">{HEAD_OF_SDC.department}</p>
              <p className="text-base text-[#52524e] leading-relaxed">{HEAD_OF_SDC.bio}</p>

              <div className="flex flex-wrap items-center gap-3 pt-3">
                <a
                  href={`mailto:${HEAD_OF_SDC.email}`}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#f3f3ef] px-5 text-xs font-medium text-[#111111] hover:bg-[#e7e7e2] transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  {HEAD_OF_SDC.email}
                </a>
                {HEAD_OF_SDC.github && (
                  <a
                    href={HEAD_OF_SDC.github}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-5 text-xs font-medium text-[#111111] hover:bg-[#f3f3ef] transition-colors"
                  >
                    GitHub
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 4. FOUNDERS OF SOFTWARE DEVELOPMENT CELL (4 Founders) */}
        <section id="founders" className="w-full px-5 sm:px-8 lg:px-14 py-16 sm:py-24 bg-[#f3f3ef] space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#0f5132]">Founding Team</p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#111111]">
                Founders of Software Development Cell
              </h2>
            </div>
            <p className="text-sm text-[#6b6b66] max-w-sm">
              The four founding members who established SDC and built Collaborators at RBCET.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FOUNDERS_OF_SDC.map((f) => (
              <article
                key={f.initials}
                className="group rounded-3xl bg-white border border-black/[0.05] p-5 flex flex-col gap-5 shadow-[0_10px_30px_-18px_rgba(17,17,17,0.14)] hover:-translate-y-0.5 hover:border-black/[0.12] transition-all"
              >
                <div className="relative aspect-[4/4] w-full rounded-2xl overflow-hidden bg-gradient-to-br from-[#ecece7] via-[#f5f5f2] to-[#e2e2dc] flex items-center justify-center">
                  {f.photoUrl ? (
                    <img
                      src={f.photoUrl}
                      alt={f.name}
                      className="h-full w-full object-cover object-top"
                    />
                  ) : (
                    <span className="h-16 w-16 rounded-full bg-[#111111] text-white flex items-center justify-center text-lg font-medium shadow-xs">
                      {f.initials}
                    </span>
                  )}
                </div>

                <div className="flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1">
                    <span className="inline-flex items-center rounded-full bg-[#f3f3ef] px-2.5 py-0.5 text-[10px] font-medium text-[#6b6b66]">
                      {f.term}
                    </span>
                    <h3 className="text-lg font-semibold tracking-[-0.02em] text-[#111111] pt-1">
                      {f.name}
                    </h3>
                    <p className="text-xs text-[#6b6b66]">{f.role}</p>
                  </div>

                  {f.github && (
                    <a
                      href={f.github}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-between pt-3 border-t border-black/[0.06] text-xs font-medium text-[#6b6b66] group-hover:text-[#111111] transition-colors"
                    >
                      <span>GitHub profile</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 5. MEMBERS OF SOFTWARE DEVELOPMENT CELL */}
        <section id="members" className="w-full px-5 sm:px-8 lg:px-14 py-16 sm:py-24 space-y-10 bg-[#fbfbf9]">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#0f5132]">The Team</p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#111111]">
                Members of Software Development Cell
              </h2>
              <p className="text-sm text-[#6b6b66]">
                Active and inactive mentors and developers of the Software Development Cell.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="flex flex-wrap items-center gap-1 rounded-full bg-white border border-black/[0.06] p-1">
                {MEMBER_FILTERS.map((flt) => (
                  <button
                    key={flt}
                    type="button"
                    onClick={() => setActiveFilter(flt)}
                    className={`h-8 rounded-full px-3.5 text-xs font-medium transition-colors cursor-pointer ${
                      activeFilter === flt
                        ? 'bg-[#111111] text-white'
                        : 'text-[#6b6b66] hover:text-[#111111]'
                    }`}
                  >
                    {flt}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-56">
                <Search className="w-4 h-4 text-[#8c8c85] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={memberQuery}
                  onChange={(e) => setMemberQuery(e.target.value)}
                  placeholder="Search members…"
                  className="h-10 w-full rounded-full border border-black/[0.06] bg-white pl-9 pr-4 text-xs text-[#111111] placeholder:text-[#8c8c85] focus:outline-none focus:ring-2 focus:ring-[#111111]/12"
                />
              </div>
            </div>
          </div>

          {loadingMembers ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="rounded-3xl bg-white border border-black/[0.05] overflow-hidden animate-pulse"
                >
                  <div className="aspect-[5/4] w-full bg-[#ecece7]" />
                  <div className="p-5 space-y-2.5">
                    <div className="h-4 w-2/3 rounded bg-[#ecece7]" />
                    <div className="h-3 w-1/2 rounded bg-[#f3f3ef]" />
                    <div className="h-3 w-full rounded bg-[#f3f3ef]" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="rounded-3xl bg-white border border-black/[0.05] p-12 text-center text-sm text-[#6b6b66]">
              {liveMembers.length === 0
                ? 'Member profiles will appear here once members are onboarded.'
                : 'No members match that filter.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredMembers.map((m) => {
                const isMentor = m.role === 'MENTOR';
                const showGithub = !isMentor && Boolean(m.githubUrl);
                const showLinkedin = Boolean(m.linkedinUrl);

                return (
                  <article
                    key={m.id}
                    id={`member-${slugifyName(m.name)}`}
                    className={`scroll-mt-24 group rounded-3xl bg-white border overflow-hidden flex flex-col shadow-[0_10px_30px_-18px_rgba(17,17,17,0.14)] hover:-translate-y-0.5 hover:border-black/[0.14] transition-all ${
                      highlightedMemberSlug === slugifyName(m.name)
                        ? 'border-[#111111] ring-2 ring-[#111111]/25 -translate-y-0.5'
                        : 'border-black/[0.05]'
                    } ${m.status === 'INACTIVE' ? 'opacity-90' : ''}`}
                  >
                    {/* Profile Photo / Avatar Header */}
                    <div className="relative aspect-[5/4] w-full bg-gradient-to-br from-[#ecece7] via-[#f4f4f0] to-[#e4eae6] flex items-center justify-center overflow-hidden">
                      {m.avatarUrl ? (
                        <img
                          src={m.avatarUrl}
                          alt={m.name}
                          className={`h-full w-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300 ${
                            m.status === 'INACTIVE' ? 'grayscale-[35%]' : ''
                          }`}
                        />
                      ) : (
                        <span className="h-16 w-16 rounded-full bg-[#111111] text-white flex items-center justify-center text-lg font-medium shadow-md">
                          {getInitials(m.name)}
                        </span>
                      )}

                      <span
                        className={`absolute top-3.5 left-3.5 rounded-full backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-medium shadow-2xs ${
                          m.status === 'ACTIVE'
                            ? 'bg-[#ecfdf5]/95 text-[#0f5132]'
                            : 'bg-white/90 text-[#6b6b66]'
                        }`}
                      >
                        {m.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                      </span>

                      <span className="absolute top-3.5 right-3.5 rounded-full bg-white/90 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-medium text-[#111111] shadow-2xs">
                        {isMentor ? 'Mentor' : 'Developer'}
                      </span>
                    </div>

                    {/* Card Body */}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-1.5">
                        <h3 className="text-base font-semibold tracking-[-0.015em] text-[#111111]">
                          {m.name}
                        </h3>
                        <p className="text-xs font-medium text-[#0f5132]">
                          {isMentor ? 'Mentor' : 'Developer'}
                          {m.department ? ` · ${m.department}` : ''}
                        </p>
                        {m.bio ? (
                          <p className="text-xs text-[#6b6b66] leading-relaxed line-clamp-3">
                            {m.bio}
                          </p>
                        ) : (
                          <p className="text-xs text-[#9a9a94] italic">
                            Member of Software Development Cell
                          </p>
                        )}
                      </div>

                      {(showGithub || showLinkedin) && (
                        <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-black/[0.06]">
                          {showGithub && m.githubUrl && (
                            <a
                              href={m.githubUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-black/[0.1] bg-[#f7f7f5] px-3 text-[11px] font-medium text-[#111111] hover:bg-[#111111] hover:text-white transition-colors"
                            >
                              <Github className="w-3.5 h-3.5" />
                              <span>GitHub</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </a>
                          )}
                          {showLinkedin && m.linkedinUrl && (
                            <a
                              href={m.linkedinUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#0a66c2]/20 bg-[#eef5fb] px-3 text-[11px] font-medium text-[#0a66c2] hover:bg-[#0a66c2] hover:text-white transition-colors"
                            >
                              <Linkedin className="w-3.5 h-3.5" />
                              <span>LinkedIn</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* 6. COMPLETED PROJECTS SHOWCASE (Only rendered when at least one project is COMPLETED) */}
        {hasCompletedProjects && (
          <section id="projects" className="w-full px-5 sm:px-8 lg:px-14 py-16 sm:py-24 bg-[#f3f3ef] space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#0f5132]">Delivered Work</p>
                <h2 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#111111]">
                  Completed Projects
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {completedProjects.map((project: PublicProject) => {
                const previewSrc =
                  project.previewImageUrl ||
                  (project.liveUrl
                    ? `https://api.microlink.io/?url=${encodeURIComponent(project.liveUrl)}&screenshot=true&meta=false&embed=screenshot.url`
                    : null);

                return (
                  <article
                    key={project.id}
                    className="group rounded-2xl bg-white border border-black/[0.07] overflow-hidden flex flex-col hover:border-black/[0.18] hover:shadow-[0_14px_34px_-18px_rgba(17,17,17,0.18)] transition-all"
                  >
                    {/* Compact 16:9 Preview */}
                    <div className="relative aspect-[16/9] w-full bg-[#111111] overflow-hidden flex items-center justify-center">
                      {previewSrc ? (
                        <img
                          src={previewSrc}
                          alt={`${project.name} preview`}
                          loading="lazy"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                          className="h-full w-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      ) : (
                        <span className="px-4 text-center text-xs font-medium text-white/75">
                          {project.name}
                        </span>
                      )}

                      <span className="absolute top-2.5 left-2.5 inline-flex items-center rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#111111]">
                        Completed
                      </span>
                      {project.completedAt && (
                        <span className="absolute top-2.5 right-2.5 inline-flex items-center rounded-full bg-[#111111]/80 px-2 py-0.5 text-[10px] font-medium text-white">
                          {new Date(project.completedAt).toLocaleDateString('en-US', {
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      )}
                    </div>

                    {/* Tight Editorial Card Body */}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1">
                        <h3 className="text-[15px] font-semibold tracking-[-0.02em] text-[#111111] leading-snug">
                          {project.name}
                        </h3>
                        {project.description && (
                          <p className="text-xs text-[#6b6b66] leading-relaxed line-clamp-2">
                            {project.description}
                          </p>
                        )}
                      </div>

                      {project.teams.length > 0 && (
                        <div className="pt-2.5 border-t border-black/[0.06] space-y-1.5 text-[11px]">
                          {project.teams.map((team, idx) => (
                            <div key={`${project.id}-${team.name}-${idx}`} className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-[#111111] truncate">
                                  {team.name}
                                </span>
                                {project.liveUrl && idx === 0 && (
                                  <a
                                    href={project.liveUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-[#111111] px-2.5 text-[10px] font-medium text-white hover:bg-[#27272a] transition-colors"
                                  >
                                    Live
                                    <ArrowUpRight className="w-3 h-3" />
                                  </a>
                                )}
                              </div>

                              {team.mentors.length > 0 && (
                                <p className="text-[#6b6b66] leading-snug">
                                  <span className="text-[#111111] font-medium">Mentor:</span>{' '}
                                  {team.mentors.map((person, i) => (
                                    <React.Fragment key={`${person}-${i}`}>
                                      <a
                                        href={`#member-${slugifyName(person)}`}
                                        onClick={(e) => {
                                          e.preventDefault();
                                          jumpToMember(person);
                                        }}
                                        className="hover:text-[#111111] underline decoration-black/20 underline-offset-2 transition-colors"
                                      >
                                        {person}
                                      </a>
                                      {i < team.mentors.length - 1 ? ', ' : ''}
                                    </React.Fragment>
                                  ))}
                                </p>
                              )}

                              {team.teamLeader && (
                                <p className="text-[#6b6b66] leading-snug">
                                  <span className="text-[#111111] font-medium">Lead:</span>{' '}
                                  <a
                                    href={`#member-${slugifyName(team.teamLeader)}`}
                                    onClick={(e) => {
                                      e.preventDefault();
                                      jumpToMember(team.teamLeader!);
                                    }}
                                    className="hover:text-[#111111] underline decoration-black/20 underline-offset-2 transition-colors"
                                  >
                                    {team.teamLeader}
                                  </a>
                                </p>
                              )}

                              {team.developers.length > 0 && (
                                <p className="text-[#6b6b66] leading-snug">
                                  <span className="text-[#111111] font-medium">Team:</span>{' '}
                                  {team.developers.map((person, i) => (
                                    <React.Fragment key={`${person}-${i}`}>
                                      <a
                                        href={`#member-${slugifyName(person)}`}
                                        onClick={(e) => {
                                          e.preventDefault();
                                          jumpToMember(person);
                                        }}
                                        className="hover:text-[#111111] underline decoration-black/20 underline-offset-2 transition-colors"
                                      >
                                        {person}
                                      </a>
                                      {i < team.developers.length - 1 ? ', ' : ''}
                                    </React.Fragment>
                                  ))}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* 6. APPLY TO JOIN FORM (Only rendered when at least one drive is open) */}
        {hasLiveDrive && (
        <section id="apply" className="w-full px-4 sm:px-8 lg:px-14 py-8 sm:py-12 bg-[#fbfbf9]">
          <div className="rounded-[24px] sm:rounded-[32px] bg-[#111111] p-4 sm:p-7 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center shadow-[0_24px_60px_-30px_rgba(17,17,17,0.35)]">
            {/* Left Heading (compact) */}
            <div className="lg:col-span-4 text-white space-y-3 sm:space-y-4">
              <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-0.5 text-[11px] font-medium text-white/90">
                {loadingDrives
                  ? 'Checking intake…'
                  : openDrives.length > 0
                    ? `Applications open · ${openDrives.length} drive${openDrives.length === 1 ? '' : 's'}`
                    : 'Intake currently closed'}
              </span>

              <div className="space-y-1.5">
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] leading-tight">
                  Apply to join SDC
                </h2>
                <p className="text-xs sm:text-sm text-white/70 leading-relaxed">
                  Submit your details and resume for the upcoming cohort.
                </p>
              </div>

              {activeDrive ? (
                <div className="rounded-xl bg-white/[0.06] border border-white/10 px-3.5 py-2.5 space-y-0.5">
                  <p className="text-[10px] font-medium text-white/55">Active drive</p>
                  <p className="text-xs font-medium text-white">{activeDrive.name}</p>
                  {activeDrive.closes_at && (
                    <p className="text-[11px] text-white/60">
                      Closes {new Date(activeDrive.closes_at).toLocaleDateString()}
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-xl bg-white/[0.06] border border-white/10 px-3.5 py-2.5 space-y-0.5">
                  <p className="text-xs font-medium text-white">No drive open right now</p>
                </div>
              )}

              <div className="hidden lg:block space-y-1 text-[11px] text-white/60 pt-1">
                <p>1. Submit profile &amp; resume</p>
                <p>2. Shortlisted exam passkey</p>
                <p>3. Interview &amp; squad onboarding</p>
              </div>
            </div>

            {/* Right White Form Card (compact 1→2→3 col grid) */}
            <div className="lg:col-span-8 rounded-[20px] sm:rounded-[24px] bg-white p-4 sm:p-6 text-[#111111]">
              {receipt ? (
                <div className="py-8 text-center space-y-4">
                  <div className="mx-auto h-12 w-12 rounded-full bg-[#ecfdf5] text-[#0f5132] flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="text-2xl font-semibold tracking-[-0.025em]">
                    Application received
                  </h3>
                  <p className="text-sm text-[#6b6b66] max-w-sm mx-auto">
                    Thank you, <strong>{receipt.candidateName}</strong>. Your application for{' '}
                    <strong>{receipt.driveName}</strong> is submitted. Updates will be sent to{' '}
                    {receipt.email}.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        openSdcApplicationPdf({
                          candidateName: receipt.candidateName,
                          branchYear: receipt.branchYear || '',
                          driveName: receipt.driveName,
                          about: receipt.about || '',
                          resumeFilename: receipt.resumeFilename || 'Attached',
                          submittedAt:
                            receipt.submittedAt || new Date().toLocaleDateString('en-IN'),
                        })
                      }
                      className="h-10 rounded-full bg-[#111111] px-6 text-xs font-medium text-white hover:bg-[#27272a] cursor-pointer"
                    >
                      Download SDC Application PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setReceipt(null)}
                      className="h-10 rounded-full border border-black/[0.12] bg-white px-5 text-xs font-medium text-[#111111] hover:bg-[#f3f3ef] cursor-pointer"
                    >
                      Submit another response
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleApplySubmit} className="space-y-4">
                  {formError && (
                    <div className="rounded-xl border border-[#fecdd3] bg-[#ffe4e6]/75 px-4 py-3 flex items-start gap-2.5 text-[#be123c] text-xs font-medium">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {openDrives.length > 1 && (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#111111]">Drive</label>
                      <select
                        value={activeDrive?.id || ''}
                        onChange={(e) => setSelectedDriveId(e.target.value)}
                        className={inputCls}
                      >
                        {openDrives.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#111111]">
                        Full name *
                      </label>
                      <input
                        type="text"
                        required
                        disabled={!activeDrive}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Your full name"
                        className={inputCls}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#111111]">
                        Year / Branch *
                      </label>
                      <input
                        type="text"
                        required
                        disabled={!activeDrive}
                        value={branchYear}
                        onChange={(e) => setBranchYear(e.target.value)}
                        placeholder="e.g. 2nd Year, CSE"
                        className={inputCls}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#111111]">
                      Resume (PDF, max 5 MB)
                    </label>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={handleFileChange}
                      className="hidden"
                      disabled={!activeDrive}
                    />
                    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-black/[0.14] bg-[#f7f7f5] px-4 py-3">
                      <button
                        type="button"
                        disabled={!activeDrive}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex h-9 items-center gap-2 rounded-full bg-white border border-black/[0.1] px-4 text-xs font-medium text-[#111111] hover:bg-[#ecece7] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload resume
                      </button>
                      {resumeFile ? (
                        <span className="inline-flex items-center gap-2 text-xs text-[#111111]">
                          <FileText className="w-4 h-4 text-[#6b6b66]" />
                          {resumeFile.filename} ({resumeFile.sizeKb} KB)
                          <button
                            type="button"
                            onClick={() => setResumeFile(null)}
                            className="text-[#6b6b66] hover:text-[#111111] cursor-pointer"
                            aria-label="Remove resume"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ) : (
                        <span className="text-xs text-[#8c8c85]">No file selected</span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="block text-xs font-medium text-[#111111]">
                        Tell me about yourself
                      </label>
                      <span className="text-[11px] font-medium text-[#6b6b66] tabular-nums">
                        {coverLetter.trim() ? coverLetter.trim().split(/\s+/).length : 0} / 50 words
                      </span>
                    </div>
                    <textarea
                      rows={2}
                      maxLength={350}
                      disabled={!activeDrive}
                      value={coverLetter}
                      onChange={(e) => {
                        const val = e.target.value;
                        const words = val.trim() ? val.trim().split(/\s+/) : [];
                        if (words.length <= 50) {
                          setCoverLetter(val);
                        }
                      }}
                      placeholder="In 2–3 lines: your focus area, top skills, and one project you're proud of."
                      className="w-full rounded-xl border border-black/[0.08] bg-[#f7f7f5] p-3 text-sm text-[#111111] placeholder:text-[#9a9a94] focus:bg-white focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                    <p className="text-[10px] text-[#8c8c85]">
                      Keep it crisp (up to 50 words / 350 chars) — everything else is pulled from your resume.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={!activeDrive || isSubmitting}
                    className="h-12 w-full rounded-full bg-[#111111] hover:bg-[#27272a] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <span>
                      {isSubmitting
                        ? 'Submitting…'
                        : activeDrive
                          ? 'Submit Application'
                          : 'Intake Closed'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
        )}
      </main>

      {/* 7. FOOTER */}
      <footer className="w-full px-5 sm:px-8 lg:px-14 pt-6 pb-8 bg-[#fbfbf9]">
        <div className="rounded-[36px] bg-[#111111] text-white px-7 sm:px-12 lg:px-14 pt-12 pb-8 space-y-10 shadow-[0_24px_60px_-30px_rgba(17,17,17,0.35)]">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">
            {/* Brand */}
            <div className="md:col-span-5 space-y-3">
              <div className="inline-flex items-center gap-2.5">
                <img
                  src="/logo-dark.svg"
                  alt="Collaborators"
                  className="h-8 w-8 shrink-0"
                />
                <span className="text-lg font-semibold tracking-[-0.03em] text-white">
                  Collaborators
                </span>
              </div>
              <p className="text-sm text-white/65 leading-relaxed max-w-sm">
                Software Development Cell at RBCET, operating under Nucleus Cell and RBMI Group of
                Institutions.
              </p>
            </div>

            {/* Sections */}
            <div className="md:col-span-3 space-y-3">
              <p className="text-xs font-medium text-white/45">Sections</p>
              <ul className="space-y-2 text-sm text-white/80">
                {visibleNavLinks.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      className="hover:text-white transition-colors"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Access */}
            <div className="md:col-span-4 space-y-4">
              <p className="text-xs font-medium text-white/45">Access &amp; Contact</p>
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  to="/login"
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-xs font-medium text-[#111111] hover:bg-[#f3f3ef] transition-colors"
                >
                  Member Login
                  <ArrowRight className="w-3.5 h-3.5 text-[#111111]" stroke="#111111" />
                </Link>
                {hasScheduledExam && (
                  <Link
                    to="/exam-portal"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.06] px-5 text-xs font-medium text-white hover:bg-white/15 transition-colors"
                  >
                    Exam Portal
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
              <a
                href={`mailto:${HEAD_OF_SDC.email}`}
                className="inline-block text-xs text-white/60 hover:text-white transition-colors"
              >
                {HEAD_OF_SDC.email}
              </a>
            </div>
          </div>

          <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-white/45">
            <span>© 2026 Collaborators</span>
            <span>RBMI Group · RBCET · Nucleus Cell</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
