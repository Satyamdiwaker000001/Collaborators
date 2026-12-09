import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Menu,
  X,
  CheckCircle2,
  ShieldCheck,
  Users,
  FolderGit2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { usePublicOpenDrives } from './hooks/usePublicRecruitment';
import { ApplicationModal } from './components/ApplicationModal';
import type { PublicRecruitmentDrive } from '@/services/api/publicRecruitmentService';

export const LandingPage: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedDrive, setSelectedDrive] = useState<PublicRecruitmentDrive | null>(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);

  const { data: openDrives, isLoading: isLoadingDrives } = usePublicOpenDrives();
  const drives = openDrives || [];

  const handleOpenApply = (drive: PublicRecruitmentDrive) => {
    setSelectedDrive(drive);
    setIsApplyModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#fafaf9] font-sans text-[#141c18] antialiased selection:bg-[#234d39] selection:text-white">
      {/* 1. EDITORIAL NAVBAR */}
      <header className="sticky top-0 z-40 w-full border-b border-[#dbe3dc] bg-[#fafaf9]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-[#234d39] flex items-center justify-center text-white font-display text-lg">
              C
            </div>
            <div className="flex flex-col">
              <span className="font-display text-lg tracking-tight text-[#141c18] leading-none">
                Collaborators
              </span>
              <span className="text-[10px] font-medium text-[#526058] tracking-[0.16em] uppercase mt-0.5">
                Engineering Guild
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-[#526058]">
            <a href="#about" className="hover:text-[#141c18] transition-colors">
              About
            </a>
            <a href="#pillars" className="hover:text-[#141c18] transition-colors">
              How We Work
            </a>
            <a href="#opportunities" className="hover:text-[#141c18] transition-colors">
              Open Drives
            </a>
            <Link to="/exam-portal" className="hover:text-[#234d39] transition-colors">
              Exam Portal
            </Link>
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Link to="/login">
              <Button variant="ghost" size="sm" className="text-xs font-medium text-[#526058] hover:text-[#141c18]">
                Sign in
              </Button>
            </Link>
            <a href="#opportunities">
              <Button variant="primary" size="sm" className="text-xs">
                Apply Now
              </Button>
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-[#526058] hover:text-[#141c18] cursor-pointer"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#dbe3dc] bg-[#fafaf9] px-5 py-4 space-y-3 text-xs font-medium">
            <a href="#about" onClick={() => setMobileMenuOpen(false)} className="block text-[#526058]">
              About
            </a>
            <a href="#pillars" onClick={() => setMobileMenuOpen(false)} className="block text-[#526058]">
              How We Work
            </a>
            <a href="#opportunities" onClick={() => setMobileMenuOpen(false)} className="block text-[#526058]">
              Open Drives
            </a>
            <Link to="/exam-portal" className="block text-[#234d39]">
              Exam Portal
            </Link>
            <div className="pt-2 flex items-center gap-2 border-t border-[#dbe3dc]">
              <Link to="/login" className="flex-1">
                <Button variant="outline" size="sm" className="w-full">
                  Sign in
                </Button>
              </Link>
              <a href="#opportunities" onClick={() => setMobileMenuOpen(false)} className="flex-1">
                <Button variant="primary" size="sm" className="w-full">
                  Apply Now
                </Button>
              </a>
            </div>
          </div>
        )}
      </header>

      {/* 2. ASYMMETRIC EDITORIAL HERO */}
      <section id="about" className="border-b border-[#dbe3dc] bg-[#f6f7f4]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#526058]">
              THE CONNECTED ENGINEERING GUILD
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.35rem] font-normal text-[#141c18] tracking-[-0.02em] leading-[1.08]">
              Build real systems.
              <span className="block italic text-[#234d39] mt-1">
                Grow with proven mentors.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#526058] leading-relaxed max-w-xl">
              Collaborators is an organized engineering workspace where developers, mentors, and
              technical leads ship production software through structured teams, transparent
              evaluations, and merit-based recruitment.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a href="#opportunities">
                <Button variant="primary" size="md" className="px-5">
                  Explore Open Drives
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </a>
              <Link to="/exam-portal">
                <Button variant="outline" size="md" className="px-5 bg-white">
                  Candidate Exam Portal
                </Button>
              </Link>
            </div>
          </div>

          {/* Right: Structured Pipeline Ledger */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#dbe3dc] bg-[#eef1eb] p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between border-b border-[#dbe3dc] pb-3.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#526058]">
                  Selection Pipeline
                </span>
                <span className="text-xs font-semibold text-[#234d39] bg-white px-2.5 py-0.5 rounded-full border border-[#dbe3dc]">
                  {isLoadingDrives ? 'Checking...' : `${drives.length} Active Drives`}
                </span>
              </div>

              <ol className="space-y-4">
                {[
                  {
                    step: '01',
                    title: 'Application & Screening',
                    desc: 'Submit your profile to an open drive for skill and resume review.',
                  },
                  {
                    step: '02',
                    title: 'Proctored Technical Exam',
                    desc: 'Complete timed objective & coding rounds using your passkey.',
                  },
                  {
                    step: '03',
                    title: 'Interview & Marksheet',
                    desc: 'Structured rubric evaluation with mentors before final merit ranking.',
                  },
                  {
                    step: '04',
                    title: 'Squad Onboarding',
                    desc: 'Selected candidates join active teams, projects, and weekly sprints.',
                  },
                ].map((item) => (
                  <li key={item.step} className="flex items-start gap-3.5">
                    <span className="font-mono text-xs font-bold text-[#234d39] bg-white border border-[#dbe3dc] rounded-md px-2 py-1 shrink-0">
                      {item.step}
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-[#141c18]">{item.title}</div>
                      <div className="text-[11px] text-[#526058] leading-relaxed mt-0.5">
                        {item.desc}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* 3. CORE PILLARS */}
      <section id="pillars" className="border-b border-[#dbe3dc] bg-[#fafaf9]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
          <div className="max-w-xl mb-12 space-y-2">
            <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#526058]">
              HOW WE WORK
            </div>
            <h2 className="font-display text-3xl font-normal text-[#141c18] tracking-tight">
              Built for accountable engineering teams.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: Users,
                num: '01',
                title: 'Mentor-Led Squads',
                desc: 'Every developer works inside a focused squad guided by an experienced mentor with clear ownership.',
              },
              {
                icon: FolderGit2,
                num: '02',
                title: 'Real Project Delivery',
                desc: 'Milestones, task dependencies, code reviews, and weekly velocity are tracked in one unified workspace.',
              },
              {
                icon: ShieldCheck,
                num: '03',
                title: 'Meritocratic Evaluation',
                desc: 'Objective assessments, proctored exams, and rubric-based interview marksheets ensure fair selection.',
              },
            ].map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.num}
                  className="rounded-2xl border border-[#dbe3dc] bg-white p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-9 w-9 rounded-lg bg-[#eef1eb] text-[#234d39] flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="font-mono text-xs text-[#526058]">{pillar.num}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#141c18]">{pillar.title}</h3>
                  <p className="text-xs text-[#526058] leading-relaxed">{pillar.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. OPEN RECRUITMENT DRIVES */}
      <section id="opportunities" className="bg-[#f6f7f4]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2">
              <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#526058]">
                OPPORTUNITIES
              </div>
              <h2 className="font-display text-3xl font-normal text-[#141c18] tracking-tight">
                Open Recruitment Drives
              </h2>
            </div>
            <p className="text-xs text-[#526058] max-w-sm">
              Select an active drive below to submit your application. Shortlisted candidates receive
              exam passkeys directly.
            </p>
          </div>

          {isLoadingDrives ? (
            <div className="rounded-2xl border border-[#dbe3dc] bg-white p-10 text-center text-xs text-[#526058]">
              Loading open recruitment drives...
            </div>
          ) : drives.length === 0 ? (
            <div className="rounded-2xl border border-[#dbe3dc] bg-white p-10 text-center space-y-2">
              <p className="text-sm font-medium text-[#141c18]">
                No open recruitment drives at the moment.
              </p>
              <p className="text-xs text-[#526058]">
                Check back soon or sign in to the Exam Portal if you already have an invite passkey.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {drives.map((drive) => (
                <div
                  key={drive.id}
                  className="rounded-2xl border border-[#dbe3dc] bg-white p-6 flex flex-col justify-between gap-5 hover:border-[#234d39]/40 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#234d39] bg-[#eef1eb] px-2.5 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3" />
                        Open Drive
                      </span>
                      {drive.closes_at && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#526058]">
                          <Clock className="w-3 h-3" />
                          Closes {new Date(drive.closes_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-xl text-[#141c18]">{drive.name}</h3>
                    {drive.description && (
                      <p className="text-xs text-[#526058] leading-relaxed line-clamp-2">
                        {drive.description}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#dbe3dc]/70">
                    <span className="text-[11px] font-mono text-[#526058]">
                      Role: DEVELOPER
                    </span>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => handleOpenApply(drive)}
                    >
                      Apply Now
                      <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. MINIMAL EDITORIAL FOOTER */}
      <footer className="border-t border-[#dbe3dc] bg-[#fafaf9]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#526058]">
          <span>Collaborators · Engineering Guild &amp; Assessment Platform</span>
          <div className="flex items-center gap-6">
            <Link to="/exam-portal" className="hover:text-[#141c18] transition-colors">
              Exam Portal
            </Link>
            <Link to="/login" className="hover:text-[#141c18] transition-colors">
              Member Sign In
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
