import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Terminal,
  ArrowRight,
  Clock,
  Menu,
  X,
  Play,
  CheckCircle2,
  Shield,
  Users,
  Code2,
} from 'lucide-react';
import { usePublicOpenDrives } from './hooks/usePublicRecruitment';
import { ApplicationModal } from './components/ApplicationModal';
import type { PublicRecruitmentDrive } from '@/services/api/publicRecruitmentService';

const SAMPLE_SNIPPETS: Record<'TypeScript' | 'Python', string[]> = {
  TypeScript: [
    'export function evaluateCandidate(score: number, interview: number) {',
    '  const combined = Math.round((score + interview) / 2);',
    '  return combined >= 75 ? "MERIT_QUALIFIED" : "REVIEW";',
    '}',
  ],
  Python: [
    'def evaluate_candidate(score: int, interview: int) -> str:',
    '    combined = round((score + interview) / 2)',
    '    return "MERIT_QUALIFIED" if combined >= 75 else "REVIEW"',
  ],
};

export const LandingPage: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedDrive, setSelectedDrive] = useState<PublicRecruitmentDrive | null>(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [activeLang, setActiveLang] = useState<'TypeScript' | 'Python'>('TypeScript');
  const [testOutput, setTestOutput] = useState<string | null>(null);

  const { data: openDrives, isLoading: isLoadingDrives } = usePublicOpenDrives();
  const drives = openDrives || [];

  const handleOpenApply = (drive: PublicRecruitmentDrive) => {
    setSelectedDrive(drive);
    setIsApplyModalOpen(true);
  };

  return (
    <div className="min-h-dvh bg-[#16171b] text-[#e6e8ec] font-sans antialiased selection:bg-[#c93b31] selection:text-white overflow-x-hidden">
      {/* 1. DARK DEVELOPER NAVBAR */}
      <header className="sticky top-0 z-40 border-b border-[#2a2d35] bg-[#16171b]/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-md bg-[#c93b31] border border-[#b84a3e] flex items-center justify-center text-white font-mono font-bold text-sm">
              &lt;/&gt;
            </div>
            <span className="font-mono text-base font-bold tracking-tight text-white">
              collaborators
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[#9ca3af]">
            <a href="#workflow" className="hover:text-white transition-colors">
              Workflow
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
              className="px-3.5 py-2 text-xs font-medium text-[#cbd5e1] hover:text-white transition-colors"
            >
              Log In
            </Link>
            <a
              href="#opportunities"
              className="px-4 py-2 rounded-md bg-[#c93b31] hover:bg-[#b84a3e] text-white text-xs font-semibold transition-colors"
            >
              Join Guild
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
          <div className="md:hidden border-t border-[#2a2d35] bg-[#1c1e23] px-5 py-4 space-y-3 text-xs font-medium">
            <a href="#workflow" onClick={() => setMobileMenuOpen(false)} className="block text-[#cbd5e1]">
              Workflow
            </a>
            <a href="#opportunities" onClick={() => setMobileMenuOpen(false)} className="block text-[#cbd5e1]">
              Open Drives
            </a>
            <Link to="/exam-portal" className="block text-[#cbd5e1]">
              Exam Portal
            </Link>
            <div className="pt-3 flex items-center gap-2 border-t border-[#2a2d35]">
              <Link
                to="/login"
                className="flex-1 text-center py-2 rounded-md border border-[#2a2d35] text-[#cbd5e1]"
              >
                Log In
              </Link>
              <a
                href="#opportunities"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center py-2 rounded-md bg-[#c93b31] text-white font-semibold"
              >
                Join Guild
              </a>
            </div>
          </div>
        )}
      </header>

      {/* 2. CODEWARS-STYLE SPLIT HERO + LIVE CODE SANDBOX */}
      <section className="border-b border-[#2a2d35] bg-[#16171b]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left: Punchy Developer Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#212329] border border-[#2a2d35] font-mono text-[11px] text-[#9ca3af]">
              <Terminal className="w-3.5 h-3.5 text-[#2e8540]" />
              <span>{isLoadingDrives ? 'syncing drives...' : `${drives.length} active recruitment drives`}</span>
            </div>

            <h1
              style={{ fontSize: 'clamp(2.25rem, 4.5vw, 3.6rem)' }}
              className="font-bold text-white tracking-[-0.03em] leading-[1.08]"
            >
              Prove your craft.
              <span className="block text-[#2e8540] mt-1">
                Ship with real squads.
              </span>
            </h1>

            <p className="text-sm sm:text-[15px] text-[#9ca3af] leading-[1.65] max-w-[50ch]">
              Collaborators is a developer-first engineering platform. Pass proctored coding &amp;
              objective assessments, clear mentor interviews, and join production teams.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#opportunities"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#c93b31] hover:bg-[#b84a3e] text-white text-sm font-semibold transition-colors group"
              >
                <span>Start Recruitment</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </a>
              <Link
                to="/exam-portal"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#212329] hover:bg-[#25272d] border border-[#2a2d35] text-[#e6e8ec] text-sm font-medium transition-colors"
              >
                Open Exam Portal
              </Link>
            </div>
          </div>

          {/* Right: Interactive Kata / Assessment Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-lg border border-[#2a2d35] bg-[#1c1e23] overflow-hidden shadow-2xl">
              {/* Editor Tab Bar */}
              <div className="px-4 py-2.5 bg-[#212329] border-b border-[#2a2d35] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {(['TypeScript', 'Python'] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => {
                        setActiveLang(lang);
                        setTestOutput(null);
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors cursor-pointer ${
                        activeLang === lang
                          ? 'bg-[#c93b31] text-white font-semibold'
                          : 'text-[#9ca3af] hover:text-white'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setTestOutput('✓ 3/3 sample assertions passed (14ms)')}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-[#c93b31] hover:bg-[#b84a3e] text-white text-[11px] font-mono font-semibold transition-colors cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  Run Sample
                </button>
              </div>

              {/* Code Lines */}
              <div className="p-4 sm:p-5 font-mono text-xs sm:text-[13px] leading-6 overflow-x-auto">
                {SAMPLE_SNIPPETS[activeLang].map((line, idx) => (
                  <div key={idx} className="flex gap-4">
                    <span className="text-[#4b5563] select-none w-4 text-right tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="text-[#e6e8ec] whitespace-pre">{line}</span>
                  </div>
                ))}
              </div>

              {/* Output Console */}
              <div className="px-4 py-3 bg-[#111215] border-t border-[#2a2d35] font-mono text-[11px] flex items-center justify-between">
                <span className={testOutput ? 'text-[#2e8540]' : 'text-[#6b7280]'}>
                  {testOutput || '// Click "Run Sample" to verify assessment runner'}
                </span>
                <span className="text-[#6b7280]">proctored-env</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. DEVELOPER PROGRESSION STRIP */}
      <section id="workflow" className="border-b border-[#2a2d35] bg-[#1c1e23]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
          <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#2e8540]">
                // PIPELINE
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
                From candidate to squad developer.
              </h2>
            </div>
            <p className="text-xs text-[#9ca3af] max-w-sm">
              Every stage is tracked, proctored, and evaluated on real engineering output.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                icon: Code2,
                tag: 'STAGE 01',
                title: 'Proctored Coding & MCQ',
                desc: 'Receive an 8-character passkey and complete timed objective & coding challenges.',
              },
              {
                icon: Shield,
                tag: 'STAGE 02',
                title: 'Interview & Marksheet',
                desc: 'Mentors grade your technical, problem-solving, and communication rubrics live.',
              },
              {
                icon: Users,
                tag: 'STAGE 03',
                title: 'Squad & Sprint Delivery',
                desc: 'Join active teams, ship project milestones, and climb the engineering leaderboard.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.tag}
                  className="rounded-lg border border-[#2a2d35] bg-[#16171b] p-6 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold text-[#2e8540]">
                      {item.tag}
                    </span>
                    <Icon className="w-4 h-4 text-[#9ca3af]" />
                  </div>
                  <h3 className="text-base font-semibold text-white">{item.title}</h3>
                  <p className="text-xs text-[#9ca3af] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. OPEN RECRUITMENT DRIVES */}
      <section id="opportunities" className="bg-[#16171b]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#2e8540]">
                // OPEN DRIVES
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
                Active Recruitment Drives
              </h2>
            </div>
            <p className="text-xs text-[#9ca3af]">
              Pick an active drive below to submit your application.
            </p>
          </div>

          {isLoadingDrives ? (
            <div className="rounded-lg border border-[#2a2d35] bg-[#1c1e23] p-8 text-center font-mono text-xs text-[#9ca3af]">
              Loading active drives...
            </div>
          ) : drives.length === 0 ? (
            <div className="rounded-lg border border-[#2a2d35] bg-[#1c1e23] p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-white">No open drives right now.</p>
              <p className="text-xs text-[#9ca3af]">
                Already invited? Head to the Exam Portal with your email and passkey.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#2a2d35] border border-[#2a2d35] rounded-lg bg-[#1c1e23] overflow-hidden">
              {drives.map((drive) => (
                <div
                  key={drive.id}
                  className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#1f2127] transition-colors group"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
                      <span className="inline-flex items-center gap-1 text-[#2e8540]">
                        <CheckCircle2 className="w-3 h-3" />
                        OPEN
                      </span>
                      {drive.closes_at && (
                        <span className="inline-flex items-center gap-1 text-[#9ca3af] tabular-nums">
                          <Clock className="w-3 h-3" />
                          Closes {new Date(drive.closes_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-white">
                      {drive.name}
                    </h3>
                    {drive.description && (
                      <p className="text-xs text-[#9ca3af] line-clamp-2 max-w-2xl">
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

      {/* 5. MINIMAL DARK FOOTER */}
      <footer className="border-t border-[#2a2d35] bg-[#16171b]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6b7280] font-mono">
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
