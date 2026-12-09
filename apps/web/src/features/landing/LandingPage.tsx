import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Terminal,
  ArrowRight,
  Clock,
  Menu,
  X,
  CheckCircle2,
  Code2,
  Award,
} from 'lucide-react';
import { usePublicOpenDrives } from './hooks/usePublicRecruitment';
import { ApplicationModal } from './components/ApplicationModal';
import type { PublicRecruitmentDrive } from '@/services/api/publicRecruitmentService';

export const LandingPage: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedDrive, setSelectedDrive] = useState<PublicRecruitmentDrive | null>(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [showBanner, setShowBanner] = useState(true);
  const [selectedLang, setSelectedLang] = useState<'TypeScript' | 'Python'>('TypeScript');
  const [cursor, setCursor] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const [scrollY, setScrollY] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrollY(y);
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? Math.min(1, y / docHeight) : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCursor({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  const { data: openDrives, isLoading: isLoadingDrives } = usePublicOpenDrives();
  const drives = openDrives || [];

  const handleOpenApply = (drive: PublicRecruitmentDrive) => {
    setSelectedDrive(drive);
    setIsApplyModalOpen(true);
  };

  return (
    <div
      style={{
        fontFamily: "'Space Grotesk', sans-serif",
        ['--font-mono' as string]: "'Space Mono', monospace",
      }}
      className="min-h-dvh bg-[#16171b] text-[#f3f4f6] antialiased selection:bg-[#c93b31] selection:text-white overflow-x-hidden [&_.font-mono]:[font-family:'Space_Mono',monospace]"
    >
      <style>{`
        @keyframes cwFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-8px); }
        }
        @keyframes cwShimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(200%); }
        }
        .cw-float { animation: cwFloat 5.5s ease-in-out infinite; }
        .cw-shimmer { animation: cwShimmer 4.5s ease-in-out infinite; }
      `}</style>
      {/* 1. GTA VI-STYLE CINEMATIC SCROLL-REACTIVE NAVBAR */}
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-500 ${
          scrollY > 36
            ? 'bg-[#0b0b0e]/85 backdrop-blur-xl border-b border-white/10 shadow-[0_10px_40px_rgba(0,0,0,0.6)]'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        {/* Scroll Progress Line */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-[#c93b31] via-[#f0564a] to-[#ffdad5] origin-left transition-transform duration-100"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3 group">
            <span className="h-2 w-2 rounded-full bg-[#c93b31] group-hover:scale-150 transition-transform duration-300" />
            <span className="text-sm sm:text-base font-bold tracking-[0.22em] text-white uppercase">
              COLLABORATORS
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-[11px] font-semibold tracking-[0.18em] uppercase text-[#a1a7b3]">
            {[
              { label: 'Dojo', href: '#dojo', isLink: false },
              { label: 'Drives', href: '#opportunities', isLink: false },
              { label: 'Exam Portal', href: '/exam-portal', isLink: true },
            ].map((item) =>
              item.isLink ? (
                <Link
                  key={item.label}
                  to={item.href}
                  className="hover:text-white transition-colors duration-200"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.label}
                  href={item.href}
                  className="hover:text-white transition-colors duration-200"
                >
                  {item.label}
                </a>
              ),
            )}
          </nav>

          <div className="hidden md:flex items-center gap-4">
            <Link
              to="/login"
              className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#cbd5e1] hover:text-white transition-colors"
            >
              Log in
            </Link>
            <a
              href="#opportunities"
              className="px-5 py-2 rounded-full bg-white text-[#111215] hover:bg-[#c93b31] hover:text-white text-[11px] font-bold tracking-[0.14em] uppercase transition-all duration-300"
            >
              Join Guild
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center text-[#a1a7b3] hover:text-white cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/10 bg-[#0b0b0e]/95 backdrop-blur-xl px-5 py-4 space-y-3 text-xs font-semibold tracking-[0.16em] uppercase">
            <a href="#dojo" onClick={() => setMobileMenuOpen(false)} className="block text-[#f3f4f6]">
              Dojo
            </a>
            <a href="#opportunities" onClick={() => setMobileMenuOpen(false)} className="block text-[#f3f4f6]">
              Drives
            </a>
            <Link to="/exam-portal" className="block text-[#f3f4f6]">
              Exam Portal
            </Link>
            <div className="pt-3 flex items-center gap-2 border-t border-white/10">
              <Link to="/login" className="flex-1 text-center py-2 rounded-full border border-white/20 text-[#f3f4f6]">
                Log in
              </Link>
              <a
                href="#opportunities"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2 rounded-full bg-white text-[#111215] font-bold"
              >
                Join Guild
              </a>
            </div>
          </div>
        )}
      </header>

      {/* ANNOUNCEMENT STRIP */}
      {showBanner && (
        <div className="bg-[#212329] border-b border-[#2a2d35] px-4 py-2 text-center text-[11px] text-[#a1a7b3] flex items-center justify-center gap-3">
          <span>
            {isLoadingDrives
              ? 'Syncing active recruitment drives...'
              : `${drives.length} active recruitment drive${drives.length === 1 ? '' : 's'} open now.`}
          </span>
          <a href="#opportunities" className="text-white underline font-medium">
            Apply now
          </a>
          <button
            type="button"
            onClick={() => setShowBanner(false)}
            className="text-[#a1a7b3] hover:text-white cursor-pointer ml-1"
            aria-label="Close banner"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2. HERO WITH CURSOR-SENSITIVE SPOTLIGHT, PARALLAX BADGES & GRID */}
      <section
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={() => setCursor((c) => ({ ...c, active: false }))}
        className="relative overflow-hidden bg-[#111215] border-b border-[#2a2d35]"
      >
        {/* Subtle Dark Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.18]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #2a2d35 1px, transparent 1px), linear-gradient(to bottom, #2a2d35 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        {/* Cursor-Reactive Parallax Language Badges */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {[
            { label: 'TS', pos: 'top-10 left-[8%]', factor: 0.025 },
            { label: 'PY', pos: 'top-16 right-[10%]', factor: -0.02 },
            { label: '{ }', pos: 'bottom-14 left-[14%]', factor: -0.03 },
            { label: 'SQL', pos: 'bottom-12 right-[15%]', factor: 0.025 },
            { label: 'GO', pos: 'top-1/2 left-[4%]', factor: 0.018 },
            { label: '</>', pos: 'top-1/3 right-[5%]', factor: -0.022 },
          ].map((b) => {
            const dx = cursor.active ? (cursor.x - 500) * b.factor : 0;
            const dy = cursor.active ? (cursor.y - 200) * b.factor : 0;
            return (
              <span
                key={b.label}
                style={{
                  transform: `translate3d(${dx}px, ${dy}px, 0)`,
                  transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                className={`absolute ${b.pos} px-2.5 py-1 rounded bg-[#1c1e23]/85 border border-[#2a2d35] font-mono text-[11px] text-[#a1a7b3]/80 cw-float`}
              >
                {b.label}
              </span>
            );
          })}
        </div>
        {/* Cursor-Following Crimson Spotlight + Base Radial Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: cursor.active
              ? `radial-gradient(460px circle at ${cursor.x}px ${cursor.y}px, rgba(201, 59, 49, 0.28), transparent 70%), radial-gradient(ellipse 60% 55% at 50% 45%, rgba(201, 59, 49, 0.16) 0%, rgba(17, 18, 21, 0) 70%)`
              : 'radial-gradient(ellipse 60% 55% at 50% 45%, rgba(201, 59, 49, 0.22) 0%, rgba(17, 18, 21, 0) 70%)',
          }}
        />
        <div
          style={{
            transform: `translate3d(0, ${Math.min(scrollY * 0.2, 80)}px, 0)`,
            opacity: Math.max(0.25, 1 - scrollY / 520),
          }}
          className="relative max-w-[1440px] mx-auto px-3 sm:px-4 pt-28 pb-20 sm:pt-36 sm:pb-28 text-center space-y-5 will-change-transform"
        >
          <h1
            style={{ fontSize: 'clamp(2.4rem, 5vw, 3.75rem)' }}
            className="font-bold tracking-[-0.03em] leading-[1.08]"
          >
            <span className="text-[#f0564a] block">Software Development Cell</span>
            <span className="text-white block">Built by Collaborators</span>
          </h1>

          <p className="text-xs sm:text-sm text-[#a1a7b3] max-w-lg mx-auto leading-relaxed">
            Collaborators is the official Software Development Cell (SDC) — where selected
            developers, mentors, and leads engineer production-grade software through structured
            sprints and merit-based evaluations.
          </p>

          <div className="pt-2">
            <a
              href="#opportunities"
              className="inline-block px-6 py-2.5 rounded bg-[#c93b31] hover:bg-[#b84a3e] text-white text-xs font-semibold transition-colors"
            >
              Get Started
            </a>
          </div>
        </div>
      </section>

      {/* 3. BENTO SHOWCASE (Exact Screenshot Structure) */}
      <section id="dojo" className="bg-[#16171b] py-14 sm:py-20">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-4 space-y-6">
          {/* Card 1: Warm Terracotta/Crimson Gradient Card */}
          <div
            className="rounded-2xl border border-[#c93b31]/30 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
            style={{
              background: 'linear-gradient(135deg, #3b1e1e 0%, #241618 55%, #1c1e23 100%)',
            }}
          >
            <div className="lg:col-span-5 space-y-3">
              <div className="h-8 w-8 rounded bg-[#c93b31] flex items-center justify-center text-white">
                <Code2 className="w-4 h-4" />
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                Inside the SDC Engineering Cell
              </h2>
              <p className="text-xs sm:text-sm text-[#d1d5db] leading-relaxed">
                At Collaborators (SDC), candidates prove their fundamentals in proctored technical
                assessments, pass mentor-led interviews, and ship real campus &amp; enterprise
                software inside dedicated squads.
              </p>
              <Link
                to="/exam-portal"
                className="inline-block mt-1 px-4 py-2 rounded bg-[#16171b]/70 hover:bg-[#16171b] border border-[#343842] text-xs font-semibold text-white transition-colors"
              >
                Open Exam Portal
              </Link>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-[#343842] bg-[#16171b]/90 p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#2a2d35] pb-2.5">
                <span className="text-xs font-semibold text-white">Your Next Challenge</span>
                <div className="flex gap-1.5">
                  {(['TypeScript', 'Python'] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setSelectedLang(lang)}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                        selectedLang === lang ? 'bg-[#c93b31] text-white' : 'bg-[#212329] text-[#a1a7b3]'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
              <div className="text-sm font-bold text-white">Reversed Strings</div>
              <div className="p-2.5 rounded bg-[#111215] border border-[#2a2d35] font-mono text-[11px] text-[#d1fae5]">
                {selectedLang === 'TypeScript'
                  ? `'world' => 'dlrow'  ·  'word' => 'drow'`
                  : `reverse("world") == "dlrow"`}
              </div>
              <div className="flex justify-end">
                <Link
                  to="/exam-portal"
                  className="px-3 py-1 rounded bg-[#c93b31] text-white text-[11px] font-mono font-bold"
                >
                  TRAIN
                </Link>
              </div>
            </div>
          </div>

          {/* 2-Column Bento Row: Instant Feedback + Diagonal Rank Pills */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-[#2a2d35] bg-[#1c1e23] p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                <div className="h-8 w-8 rounded bg-[#212329] border border-[#343842] flex items-center justify-center text-[#a1a7b3]">
                  <Terminal className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-white">Get instant feedback</h3>
                <p className="text-xs text-[#a1a7b3] leading-relaxed">
                  Solve kata with your coding style right in the browser and use test cases to check
                  it as you progress.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#111215] border border-[#2a2d35] font-mono text-[11px] space-y-1.5">
                <div className="text-[#a1a7b3]">Time: 412ms · Passed: 4 · Failed: 0</div>
                <div className="text-[#2e8540] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Test Passed: Value == &apos;dlrow&apos;</span>
                </div>
                <div className="text-[#2e8540] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Test Passed: Value == &apos;olleh&apos;</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#2a2d35] bg-[#1c1e23] p-6 sm:p-7 flex flex-col justify-between gap-6 overflow-hidden">
              <div className="space-y-2.5">
                <div className="h-8 w-8 rounded bg-[#212329] border border-[#343842] flex items-center justify-center text-[#a1a7b3]">
                  <Award className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-bold text-white">Earn ranks and honor</h3>
                <p className="text-xs text-[#a1a7b3] leading-relaxed">
                  Kata code challenges are ranked from beginner to expert level. As you complete
                  higher-ranked kata, you level up your rank.
                </p>
              </div>
              {/* Staggered Colored Rank Grid (Matches Screenshot) */}
              <div className="grid grid-cols-3 gap-2 pt-2">
                <span className="py-1.5 text-center rounded bg-[#eab308] text-[#111215] font-mono text-xs font-bold">
                  6 kyu
                </span>
                <span className="py-1.5 text-center rounded bg-[#3b82f6] text-white font-mono text-xs font-bold">
                  4 kyu
                </span>
                <span className="py-1.5 text-center rounded bg-[#8b5cf6] text-white font-mono text-xs font-bold">
                  2 kyu
                </span>
                <span className="py-1.5 text-center rounded bg-[#f3f4f6] text-[#111215] font-mono text-xs font-bold">
                  7 kyu
                </span>
                <span className="py-1.5 text-center rounded bg-[#2563eb] text-white font-mono text-xs font-bold">
                  3 kyu
                </span>
                <span className="py-1.5 text-center rounded bg-[#343842] text-[#f3f4f6] font-mono text-xs font-bold">
                  1 dan
                </span>
              </div>
            </div>
          </div>

          {/* Community Heading + Terracotta Stats Bar */}
          <div className="pt-8 space-y-6 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Collaborators · Software Development Cell (SDC)
            </h2>
            <div
              className="relative overflow-hidden rounded-xl p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-3 gap-6 text-white"
              style={{
                background: 'linear-gradient(90deg, #9c4237 0%, #c93b31 50%, #a8443a 100%)',
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/10 to-transparent cw-shimmer"
              />
              <div>
                <div className="text-2xl sm:text-3xl font-bold font-mono">SDC</div>
                <div className="text-[11px] text-[#ffdad5] mt-1">Official Software Development Cell</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold font-mono">100%</div>
                <div className="text-[11px] text-[#ffdad5] mt-1">Merit &amp; Rubric-Based Selection</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-bold font-mono">4-Stage</div>
                <div className="text-[11px] text-[#ffdad5] mt-1">Screen · Exam · Interview · Squad</div>
              </div>
            </div>
          </div>

          {/* What can I use Collaborators for? (3-col + 2-col Bento from video) */}
          <div className="pt-10 space-y-6">
            <div className="text-center space-y-1">
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Why join Collaborators (SDC)?
              </h2>
              <p className="text-xs text-[#a1a7b3]">From candidate assessment to production engineering...</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  title: 'Get new perspectives',
                  desc: 'Solve challenges then view how others solved the same problem. Pick up new techniques from experienced developers.',
                },
                {
                  title: 'Learn new languages',
                  desc: 'Solve challenges in a language you are comfortable with, then level up across TypeScript, Python, Go, and more.',
                },
                {
                  title: 'Compete with peers',
                  desc: 'Track your sprint velocity, code reviews, and leaderboard rank alongside your squad.',
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl border border-[#2a2d35] bg-[#1c1e23] p-6 space-y-2.5"
                >
                  <div className="h-7 w-7 rounded bg-[#c93b31]/20 border border-[#c93b31]/40 flex items-center justify-center text-[#f0564a] font-mono text-xs font-bold">
                    &gt;_
                  </div>
                  <h3 className="text-base font-bold text-white">{card.title}</h3>
                  <p className="text-xs text-[#a1a7b3] leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[
                {
                  title: 'Build self-confidence',
                  desc: 'Push yourself to your limits in proctored assessments and prove your engineering readiness.',
                },
                {
                  title: 'Become a mentor',
                  desc: 'Lend your expertise to others by reviewing code, grading interview rubrics, and guiding squads.',
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-2xl border border-[#2a2d35] bg-[#1c1e23] p-6 space-y-2.5"
                >
                  <div className="h-7 w-7 rounded bg-[#c93b31]/20 border border-[#c93b31]/40 flex items-center justify-center text-[#f0564a] font-mono text-xs font-bold">
                    #
                  </div>
                  <h3 className="text-base font-bold text-white">{card.title}</h3>
                  <p className="text-xs text-[#a1a7b3] leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. OPEN RECRUITMENT DRIVES */}
      <section id="opportunities" className="bg-[#111215] border-t border-[#2a2d35] py-14 sm:py-20">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-4 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">Open Recruitment Drives</h2>
              <p className="text-xs text-[#a1a7b3] mt-1">
                Apply to an active drive to receive your exam passkey.
              </p>
            </div>
          </div>

          {isLoadingDrives ? (
            <div className="rounded-xl border border-[#2a2d35] bg-[#1c1e23] p-8 text-center font-mono text-xs text-[#a1a7b3]">
              Loading active drives...
            </div>
          ) : drives.length === 0 ? (
            <div className="rounded-xl border border-[#2a2d35] bg-[#1c1e23] p-8 text-center text-xs text-[#a1a7b3]">
              No open drives right now. Already invited? Open the Exam Portal.
            </div>
          ) : (
            <div className="divide-y divide-[#2a2d35] border border-[#2a2d35] rounded-xl bg-[#1c1e23] overflow-hidden">
              {drives.map((drive) => (
                <div
                  key={drive.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#212329] transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-3 text-[11px] font-mono">
                      <span className="text-[#2e8540] font-semibold">OPEN</span>
                      {drive.closes_at && (
                        <span className="text-[#a1a7b3] inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Closes {new Date(drive.closes_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-white">{drive.name}</h3>
                    {drive.description && (
                      <p className="text-xs text-[#a1a7b3] line-clamp-1">{drive.description}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenApply(drive)}
                    className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#c93b31] hover:bg-[#b84a3e] text-white text-xs font-semibold cursor-pointer"
                  >
                    <span>Apply</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Green Qualified-Style Bottom Banner (Matches Screenshot) */}
          <div className="rounded-2xl border border-[#2e8540]/30 bg-gradient-to-r from-[#183320] to-[#13291a] p-8 text-center space-y-3 mt-8">
            <div className="text-lg font-bold text-white">Ready for your assessment?</div>
            <p className="text-xs text-[#d1fae5]/80 max-w-md mx-auto">
              Sign in with your invited email and 8-character passkey to enter the proctored exam
              environment.
            </p>
            <Link
              to="/exam-portal"
              className="inline-block px-5 py-2 rounded bg-[#2e8540] hover:bg-[#256f34] text-white text-xs font-semibold transition-colors"
            >
              Launch Exam Portal
            </Link>
          </div>
        </div>
      </section>

      {/* 5. FOOTER */}
      <footer className="border-t border-[#2a2d35] bg-[#16171b]">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#a1a7b3] font-mono">
          <span>collaborators · software development cell (SDC)</span>
          <div className="flex items-center gap-6">
            <Link to="/exam-portal" className="hover:text-white transition-colors">
              /exam-portal
            </Link>
            <Link to="/login" className="hover:text-white transition-colors">
              /login
            </Link>
          </div>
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
