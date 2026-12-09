import React, { useState } from 'react';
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

  const { data: openDrives, isLoading: isLoadingDrives } = usePublicOpenDrives();
  const drives = openDrives || [];

  const handleOpenApply = (drive: PublicRecruitmentDrive) => {
    setSelectedDrive(drive);
    setIsApplyModalOpen(true);
  };

  return (
    <div className="min-h-dvh bg-[#16171b] text-[#f3f4f6] font-sans antialiased selection:bg-[#c93b31] selection:text-white overflow-x-hidden">
      {/* 1. NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-[#2a2d35] bg-[#16171b]/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-md bg-[#c93b31] flex items-center justify-center text-white font-mono font-bold text-sm">
              &lt;/&gt;
            </div>
            <span className="font-mono text-base font-bold tracking-tight text-white">
              collaborators
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[#a1a7b3]">
            <a href="#dojo" className="hover:text-white transition-colors">
              Dojo
            </a>
            <a href="#opportunities" className="hover:text-white transition-colors">
              Open Drives
            </a>
            <Link to="/exam-portal" className="hover:text-white transition-colors">
              Exam Portal
            </Link>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link
              to="/login"
              className="px-3.5 py-2 text-xs font-medium text-[#f3f4f6] hover:text-white transition-colors"
            >
              Log in
            </Link>
            <a
              href="#opportunities"
              className="px-4 py-2 rounded-md bg-[#c93b31] hover:bg-[#b84a3e] text-white text-xs font-semibold transition-colors"
            >
              Join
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
          <div className="md:hidden border-t border-[#2a2d35] bg-[#1c1e23] px-5 py-4 space-y-3 text-xs font-medium">
            <a href="#dojo" onClick={() => setMobileMenuOpen(false)} className="block text-[#f3f4f6]">
              Dojo
            </a>
            <a href="#opportunities" onClick={() => setMobileMenuOpen(false)} className="block text-[#f3f4f6]">
              Open Drives
            </a>
            <Link to="/exam-portal" className="block text-[#f3f4f6]">
              Exam Portal
            </Link>
            <div className="pt-3 flex items-center gap-2 border-t border-[#2a2d35]">
              <Link to="/login" className="flex-1 text-center py-2 rounded-md border border-[#343842] text-[#f3f4f6]">
                Log in
              </Link>
              <a
                href="#opportunities"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2 rounded-md bg-[#c93b31] text-white font-semibold"
              >
                Join
              </a>
            </div>
          </div>
        )}
      </header>

      {/* ANNOUNCEMENT BAR (Matches Stitch) */}
      {showBanner && (
        <div className="bg-[#3b1e1e] border-b border-[#c93b31]/30 px-4 py-2 text-center text-xs text-[#ffdad5] flex items-center justify-center gap-3">
          <span>
            {isLoadingDrives
              ? 'Checking active recruitment drives...'
              : `${drives.length} active recruitment drive${drives.length === 1 ? '' : 's'} open now.`}
          </span>
          <a href="#opportunities" className="underline font-semibold text-white">
            Apply now
          </a>
          <button
            type="button"
            onClick={() => setShowBanner(false)}
            className="text-[#ffdad5]/70 hover:text-white cursor-pointer ml-2"
            aria-label="Close banner"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2. CENTERED HERO (Matches Stitch Codewars Hero) */}
      <section className="border-b border-[#2a2d35] bg-[#111215]">
        <div className="max-w-4xl mx-auto px-5 sm:px-8 py-20 sm:py-28 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1c1e23] border border-[#2a2d35] font-mono text-[11px] text-[#a1a7b3]">
            <span>TypeScript</span>
            <span className="text-[#3e434e]">•</span>
            <span>Python</span>
            <span className="text-[#3e434e]">•</span>
            <span>System Design</span>
          </div>

          <h1
            style={{ fontSize: 'clamp(2.5rem, 5vw, 4rem)' }}
            className="font-bold text-white tracking-[-0.03em] leading-[1.06]"
          >
            Achieve mastery
            <span className="block text-[#f0564a]">through challenge</span>
          </h1>

          <p className="text-sm sm:text-base text-[#a1a7b3] max-w-xl mx-auto leading-relaxed">
            Sharpen your engineering craft on real-world assessments, clear mentor interviews, and
            ship production software with high-performing squads.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href="#opportunities"
              className="px-6 py-3 rounded-md bg-[#c93b31] hover:bg-[#b84a3e] text-white text-sm font-semibold transition-colors"
            >
              Get Started
            </a>
            <Link
              to="/exam-portal"
              className="px-6 py-3 rounded-md bg-[#1c1e23] hover:bg-[#2a2d35] border border-[#343842] text-[#f3f4f6] text-sm font-medium transition-colors"
            >
              Exam Portal
            </Link>
          </div>
        </div>
      </section>

      {/* 3. STITCH 3-PART DOJO SHOWCASE */}
      <section id="dojo" className="border-b border-[#2a2d35] bg-[#16171b]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 space-y-12">
          {/* Card 1: Your Next Challenge */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-3">
              <div className="inline-flex items-center gap-2 text-[#f0564a] font-mono text-xs font-semibold">
                <Code2 className="w-4 h-4" />
                <span>SHARPEN YOUR CODING SKILLS</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Join the Dojo
              </h2>
              <p className="text-sm text-[#a1a7b3] leading-relaxed">
                Tackle timed objective and coding rounds in our proctored exam environment with
                real-time test cases and clean rubric evaluation.
              </p>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-[#2a2d35] bg-[#1c1e23] p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2a2d35] pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-white">Your Next Challenge</span>
                  <span className="px-2 py-0.5 rounded bg-[#212329] border border-[#343842] font-mono text-[10px] text-[#a1a7b3]">
                    8 kyu
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {(['TypeScript', 'Python'] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setSelectedLang(lang)}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono cursor-pointer ${
                        selectedLang === lang
                          ? 'bg-[#c93b31] text-white font-semibold'
                          : 'bg-[#212329] text-[#a1a7b3]'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-base font-bold text-white">Reversed Strings</div>
                <p className="text-xs text-[#a1a7b3]">
                  Complete the solution so that it reverses the string passed into it.
                </p>
                <div className="p-3 rounded-lg bg-[#111215] border border-[#2a2d35] font-mono text-xs text-[#d1fae5]">
                  {selectedLang === 'TypeScript'
                    ? `'world' => 'dlrow'   |   'word' => 'drow'`
                    : `reverse("world") == "dlrow"   |   reverse("word") == "drow"`}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="flex gap-2 text-[10px] font-mono text-[#a1a7b3]">
                  <span className="px-2 py-0.5 rounded bg-[#212329]">STRINGS</span>
                  <span className="px-2 py-0.5 rounded bg-[#212329]">FUNDAMENTALS</span>
                </div>
                <Link
                  to="/exam-portal"
                  className="px-4 py-1.5 rounded bg-[#c93b31] hover:bg-[#b84a3e] text-white text-xs font-mono font-bold transition-colors"
                >
                  TRAIN
                </Link>
              </div>
            </div>
          </div>

          {/* Card 2 & 3: Instant Feedback + Ranks */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-xl border border-[#2a2d35] bg-[#1c1e23] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#2e8540]">
                  <Terminal className="w-4 h-4" />
                  Get instant feedback
                </span>
                <span className="font-mono text-[11px] text-[#a1a7b3]">Time: 412ms</span>
              </div>
              <div className="p-4 rounded-lg bg-[#111215] border border-[#2a2d35] font-mono text-xs space-y-2">
                <div className="text-[#d1fae5] font-semibold">Passed: 4 · Failed: 0</div>
                <div className="text-[#2e8540] flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Test Passed: Value == &apos;dlrow&apos;</span>
                </div>
                <div className="text-[#2e8540] flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Test Passed: Value == &apos;olleh&apos;</span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#2a2d35] bg-[#1c1e23] p-6 space-y-4">
              <div className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#f0564a]">
                <Award className="w-4 h-4" />
                Earn ranks and honor
              </div>
              <p className="text-xs text-[#a1a7b3]">
                Progress from candidate assessment to verified squad developer and mentor.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                {['8 kyu', '7 kyu', '6 kyu', '5 kyu', '4 kyu', '3 kyu', '2 kyu', '1 dan'].map((rank) => (
                  <span
                    key={rank}
                    className="px-2.5 py-1 rounded bg-[#111215] border border-[#2a2d35] font-mono text-xs text-[#f3f4f6]"
                  >
                    {rank}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. OPEN RECRUITMENT DRIVES */}
      <section id="opportunities" className="bg-[#111215]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#f0564a]">
                // OPEN DRIVES
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
                Active Recruitment Drives
              </h2>
            </div>
            <p className="text-xs text-[#a1a7b3]">
              Pick an active drive below to submit your application.
            </p>
          </div>

          {isLoadingDrives ? (
            <div className="rounded-lg border border-[#2a2d35] bg-[#1c1e23] p-8 text-center font-mono text-xs text-[#a1a7b3]">
              Loading active drives...
            </div>
          ) : drives.length === 0 ? (
            <div className="rounded-lg border border-[#2a2d35] bg-[#1c1e23] p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-white">No open drives right now.</p>
              <p className="text-xs text-[#a1a7b3]">
                Already invited? Head to the Exam Portal with your email and passkey.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#2a2d35] border border-[#2a2d35] rounded-lg bg-[#1c1e23] overflow-hidden">
              {drives.map((drive) => (
                <div
                  key={drive.id}
                  className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#212329] transition-colors group"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
                      <span className="inline-flex items-center gap-1 text-[#2e8540]">
                        <CheckCircle2 className="w-3 h-3" />
                        OPEN
                      </span>
                      {drive.closes_at && (
                        <span className="inline-flex items-center gap-1 text-[#a1a7b3] tabular-nums">
                          <Clock className="w-3 h-3" />
                          Closes {new Date(drive.closes_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-white">
                      {drive.name}
                    </h3>
                    {drive.description && (
                      <p className="text-xs text-[#a1a7b3] line-clamp-2 max-w-2xl">
                        {drive.description}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenApply(drive)}
                    className="shrink-0 self-start sm:self-center inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#c93b31] hover:bg-[#b84a3e] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <span>Apply</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. FOOTER */}
      <footer className="border-t border-[#2a2d35] bg-[#16171b]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#a1a7b3] font-mono">
          <span>collaborators · engineering guild</span>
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
