import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Terminal,
  ArrowRight,
  Clock,
  Menu,
  X,
  CheckCircle2,
} from 'lucide-react';
import { usePublicOpenDrives } from './hooks/usePublicRecruitment';
import { ApplicationModal } from './components/ApplicationModal';
import type { PublicRecruitmentDrive } from '@/services/api/publicRecruitmentService';

export const LandingPage: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedDrive, setSelectedDrive] = useState<PublicRecruitmentDrive | null>(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [selectedLang, setSelectedLang] = useState<'TypeScript' | 'Python'>('TypeScript');
  const [scrollY, setScrollY] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [runnerSpot, setRunnerSpot] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const { data: openDrives, isLoading: isLoadingDrives } = usePublicOpenDrives();
  const drives = openDrives || [];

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

  const handleOpenApply = (drive: PublicRecruitmentDrive) => {
    setSelectedDrive(drive);
    setIsApplyModalOpen(true);
  };

  return (
    <div
      style={{
        fontFamily: "'Space Grotesk', sans-serif",
      }}
      className="min-h-dvh bg-[#0d0e11] text-[#f3f4f6] antialiased selection:bg-[#c93b31] selection:text-white overflow-x-hidden [&_.font-mono]:[font-family:'Space_Mono',monospace]"
    >
      {/* 1. CLEAN ALIGNED NAVBAR */}
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          scrollY > 24
            ? 'bg-[#0d0e11]/90 backdrop-blur-xl border-b border-white/[0.08]'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-[#c93b31] origin-left transition-transform duration-100"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-baseline gap-2.5">
            <span className="text-base font-bold tracking-tight text-white">
              Collaborators
            </span>
            <span className="hidden sm:inline font-mono text-[11px] text-[#9ca3af]">
              by SDC
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-[#9ca3af]">
            <a href="#process" className="hover:text-white transition-colors">
              Process
            </a>
            <a href="#opportunities" className="hover:text-white transition-colors">
              Open Drives
            </a>
            <Link to="/exam-portal" className="hover:text-white transition-colors">
              Exam Portal
            </Link>
          </nav>

          <div className="hidden md:flex items-center gap-4">
            <Link
              to="/login"
              className="text-xs font-medium text-[#cbd5e1] hover:text-white transition-colors"
            >
              Log in
            </Link>
            <a
              href="#opportunities"
              className="px-4 py-2 rounded-md bg-[#c93b31] hover:bg-[#b84a3e] text-white text-xs font-semibold transition-colors"
            >
              Apply
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center text-[#9ca3af] hover:text-white cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/[0.08] bg-[#131418] px-6 py-4 space-y-3 text-xs font-medium">
            <a href="#process" onClick={() => setMobileMenuOpen(false)} className="block text-[#f3f4f6]">
              Process
            </a>
            <a href="#opportunities" onClick={() => setMobileMenuOpen(false)} className="block text-[#f3f4f6]">
              Open Drives
            </a>
            <Link to="/exam-portal" className="block text-[#f3f4f6]">
              Exam Portal
            </Link>
            <div className="pt-3 flex items-center gap-2 border-t border-white/[0.08]">
              <Link to="/login" className="flex-1 text-center py-2 rounded-md border border-white/15 text-[#f3f4f6]">
                Log in
              </Link>
              <a
                href="#opportunities"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2 rounded-md bg-[#c93b31] text-white font-semibold"
              >
                Apply
              </a>
            </div>
          </div>
        )}
      </header>

      {/* 2. HERO */}
      <section className="relative overflow-hidden border-b border-white/[0.08]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 55% 50% at 50% 35%, rgba(201, 59, 49, 0.16) 0%, rgba(13, 14, 17, 0) 70%)',
          }}
        />
        <div
          style={{
            transform: `translate3d(0, ${Math.min(scrollY * 0.14, 48)}px, 0)`,
            opacity: Math.max(0.35, 1 - scrollY / 560),
          }}
          className="relative max-w-6xl mx-auto px-6 pt-32 pb-20 sm:pt-40 sm:pb-28 will-change-transform"
        >
          <div className="max-w-3xl space-y-6">
            <div className="font-mono text-xs text-[#f0564a] tracking-wide">
              COLLABORATORS · BY SOFTWARE DEVELOPMENT CELL (SDC)
            </div>

            <h1
              style={{ fontSize: 'clamp(2.4rem, 5vw, 4rem)' }}
              className="font-bold tracking-[-0.03em] leading-[1.06] text-white"
            >
              Engineering talent,
              <span className="block text-[#a1a7b3] font-medium">
                evaluated on real work.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#9ca3af] max-w-xl leading-relaxed">
              Collaborators is the official workspace of the Software Development Cell. Candidates
              complete proctored assessments and mentor interviews before joining active
              engineering squads.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#opportunities"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#c93b31] hover:bg-[#b84a3e] text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                <span>View Open Drives</span>
                <ArrowRight className="w-4 h-4" />
              </a>
              <Link
                to="/exam-portal"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#18191e] hover:bg-[#21232a] border border-white/[0.1] text-[#f3f4f6] text-xs sm:text-sm font-medium transition-colors"
              >
                Candidate Exam Portal
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. PROCESS & ASSESSMENT PREVIEW */}
      <section id="process" className="border-b border-white/[0.08] bg-[#111216]">
        <div className="max-w-6xl mx-auto px-6 py-20 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#f0564a]">
                Selection Flow
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Four structured stages from application to squad.
              </h2>
            </div>

            <ol className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {[
                { num: '01', title: 'Application & Screening', desc: 'Resume and skill review by SDC mentors.' },
                { num: '02', title: 'Proctored Assessment', desc: 'Timed coding & objective rounds via passkey.' },
                { num: '03', title: 'Interview & Marksheet', desc: 'Rubric-based scoring before merit ranking.' },
                { num: '04', title: 'Squad Provisioning', desc: 'Direct onboarding into active SDC teams.' },
              ].map((step) => (
                <li key={step.num} className="py-4 flex items-start gap-4">
                  <span className="font-mono text-xs text-[#f0564a] pt-0.5">{step.num}</span>
                  <div>
                    <div className="text-sm font-semibold text-white">{step.title}</div>
                    <div className="text-xs text-[#9ca3af] mt-0.5">{step.desc}</div>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div
            onMouseMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setRunnerSpot({ x: e.clientX - r.left, y: e.clientY - r.top, active: true });
            }}
            onMouseLeave={() => setRunnerSpot((s) => ({ ...s, active: false }))}
            className="relative lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#16171c] overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: runnerSpot.active ? 1 : 0,
                background: `radial-gradient(320px circle at ${runnerSpot.x}px ${runnerSpot.y}px, rgba(201, 59, 49, 0.14), transparent 70%)`,
              }}
            />
            <div className="px-5 py-3 bg-[#1c1e24] border-b border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2 font-mono text-xs text-[#cbd5e1]">
                <Terminal className="w-3.5 h-3.5 text-[#f0564a]" />
                <span>sdc-assessment-runner</span>
              </div>
              <div className="flex gap-1.5">
                {(['TypeScript', 'Python'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setSelectedLang(lang)}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono cursor-pointer transition-colors ${
                      selectedLang === lang
                        ? 'bg-[#c93b31] text-white font-semibold'
                        : 'bg-[#111216] text-[#9ca3af] hover:text-white'
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="p-4 rounded-lg bg-[#0d0e11] border border-white/[0.06] font-mono text-xs leading-6 text-[#e6e8ec] overflow-x-auto">
                {selectedLang === 'TypeScript' ? (
                  <pre>{`function evaluateCandidate(exam: number, interview: number) {\n  const finalScore = Math.round((exam + interview) / 2);\n  return finalScore >= 75 ? 'MERIT_QUALIFIED' : 'REVIEW';\n}`}</pre>
                ) : (
                  <pre>{`def evaluate_candidate(exam: int, interview: int) -> str:\n    final_score = round((exam + interview) / 2)\n    return 'MERIT_QUALIFIED' if final_score >= 75 else 'REVIEW'`}</pre>
                )}
              </div>

              <div className="p-4 rounded-lg bg-[#0d0e11] border border-white/[0.06] font-mono text-xs space-y-1.5">
                <div className="text-[#9ca3af]">Time: 412ms · Passed: 4 · Failed: 0</div>
                <div className="text-[#2e8540] flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>All sample assertions passed</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. OPEN RECRUITMENT DRIVES */}
      <section id="opportunities" className="bg-[#0d0e11] py-20 sm:py-24">
        <div className="max-w-6xl mx-auto px-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#f0564a]">
                Recruitment
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
                Open Drives
              </h2>
            </div>
            <p className="text-xs text-[#9ca3af]">
              Apply to an active drive to receive your exam passkey.
            </p>
          </div>

          {isLoadingDrives ? (
            <div className="rounded-xl border border-white/[0.08] bg-[#16171c] p-8 text-center font-mono text-xs text-[#9ca3af]">
              Loading active drives...
            </div>
          ) : drives.length === 0 ? (
            <div className="rounded-xl border border-white/[0.08] bg-[#16171c] p-8 text-center text-xs text-[#9ca3af]">
              No open drives right now. Already invited?{' '}
              <Link to="/exam-portal" className="text-white underline">
                Open the Exam Portal
              </Link>
              .
            </div>
          ) : (
            <div className="divide-y divide-white/[0.08] border border-white/[0.08] rounded-xl bg-[#16171c] overflow-hidden">
              {drives.map((drive) => (
                <div
                  key={drive.id}
                  className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#1c1e24] transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-3 text-[11px] font-mono">
                      <span className="text-[#2e8540] font-semibold">OPEN</span>
                      {drive.closes_at && (
                        <span className="text-[#9ca3af] inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Closes {new Date(drive.closes_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-white">{drive.name}</h3>
                    {drive.description && (
                      <p className="text-xs text-[#9ca3af] line-clamp-1">{drive.description}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenApply(drive)}
                    className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#c93b31] hover:bg-[#b84a3e] text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <span>Apply</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. FOOTER */}
      <footer className="border-t border-white/[0.08] bg-[#0d0e11]">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9ca3af] font-mono">
          <span>Collaborators · by Software Development Cell (SDC)</span>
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
