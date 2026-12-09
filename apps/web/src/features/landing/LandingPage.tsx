import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { usePublicOpenDrives } from './hooks/usePublicRecruitment';
import { ApplicationModal } from './components/ApplicationModal';
import type { PublicRecruitmentDrive } from '@/services/api/publicRecruitmentService';

function useReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

export const LandingPage: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedDrive, setSelectedDrive] = useState<PublicRecruitmentDrive | null>(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);

  const { data: openDrives, isLoading: isLoadingDrives } = usePublicOpenDrives();
  const drives = openDrives || [];

  const heroReveal = useReveal<HTMLDivElement>();
  const storyReveal = useReveal<HTMLDivElement>();
  const drivesReveal = useReveal<HTMLDivElement>();

  const handleOpenApply = (drive: PublicRecruitmentDrive) => {
    setSelectedDrive(drive);
    setIsApplyModalOpen(true);
  };

  return (
    <div className="min-h-dvh bg-[#fafaf9] font-sans text-[#141c18] antialiased selection:bg-[#234d39] selection:text-white overflow-x-hidden">
      {/* 1. HAIRLINE NAVBAR */}
      <header className="sticky top-0 z-40 w-full border-b border-[#141c18]/[0.08] bg-[#fafaf9]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="h-8 w-8 rounded-lg bg-[#234d39] flex items-center justify-center text-white font-display text-lg transition-transform duration-200 group-hover:scale-[1.03]">
              C
            </div>
            <span className="font-display text-xl tracking-[-0.02em] text-[#141c18]">
              Collaborators
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-[#526058]">
            <a href="#process" className="hover:text-[#141c18] transition-colors">
              Process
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
                Apply
              </Button>
            </a>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden min-h-[44px] min-w-[44px] flex items-center justify-center text-[#526058] hover:text-[#141c18] cursor-pointer"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#141c18]/[0.08] bg-[#fafaf9] px-5 py-4 space-y-3 text-xs font-medium">
            <a href="#process" onClick={() => setMobileMenuOpen(false)} className="block text-[#526058]">
              Process
            </a>
            <a href="#opportunities" onClick={() => setMobileMenuOpen(false)} className="block text-[#526058]">
              Open Drives
            </a>
            <Link to="/exam-portal" className="block text-[#234d39]">
              Exam Portal
            </Link>
            <div className="pt-2 flex items-center gap-2 border-t border-[#141c18]/[0.08]">
              <Link to="/login" className="flex-1">
                <Button variant="outline" size="sm" className="w-full">
                  Sign in
                </Button>
              </Link>
              <a href="#opportunities" onClick={() => setMobileMenuOpen(false)} className="flex-1">
                <Button variant="primary" size="sm" className="w-full">
                  Apply
                </Button>
              </a>
            </div>
          </div>
        )}
      </header>

      {/* 2. EDITORIAL HERO */}
      <section className="border-b border-[#141c18]/[0.08] bg-[#f6f7f4]">
        <div
          ref={heroReveal.ref}
          className={`max-w-6xl mx-auto px-5 sm:px-8 py-20 sm:py-28 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            heroReveal.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <div className="max-w-3xl space-y-6">
            <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.2em] text-[#526058]">
              <span>Engineering Guild</span>
              <span className="text-[#141c18]/20">/</span>
              <span className="tabular-nums text-[#234d39]">
                {isLoadingDrives ? 'Checking drives' : `${drives.length} Open Drives`}
              </span>
            </div>

            <h1
              style={{ fontSize: 'clamp(2.5rem, 5.2vw, 4.25rem)' }}
              className="font-display font-normal text-[#141c18] tracking-[-0.035em] leading-[1.05]"
            >
              Build production systems.
              <span className="block italic text-[#234d39] mt-1">
                Ship alongside mentors.
              </span>
            </h1>

            <p className="text-[15px] sm:text-base text-[#526058] leading-[1.65] max-w-[54ch]">
              An organized engineering workspace where developers, mentors, and leads deliver real
              software through structured squads, proctored evaluations, and merit-based selection.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a href="#opportunities">
                <Button variant="primary" size="md" className="group px-5">
                  Explore Open Drives
                  <ArrowRight className="w-4 h-4 ml-2 transition-transform duration-200 group-hover:translate-x-1" />
                </Button>
              </a>
              <Link to="/exam-portal">
                <Button variant="outline" size="md" className="px-5 bg-white">
                  Candidate Exam Portal
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. STICKY-LEFT / SCROLLING-RIGHT SELECTION ARCHITECTURE */}
      <section id="process" className="border-b border-[#141c18]/[0.08] bg-[#fafaf9]">
        <div
          ref={storyReveal.ref}
          className={`max-w-6xl mx-auto px-5 sm:px-8 py-20 sm:py-28 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            storyReveal.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
          }`}
        >
          <div className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start space-y-4">
            <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#526058]">
              SELECTION ARCHITECTURE
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#141c18] tracking-[-0.03em] leading-[1.1]">
              Transparent from application to squad.
            </h2>
            <p className="text-sm text-[#526058] leading-[1.65] max-w-[40ch]">
              Every candidate progresses through four verifiable stages. No black-box resumes, no
              untracked decisions.
            </p>
          </div>

          <div className="lg:col-span-7 divide-y divide-[#141c18]/[0.08] border-y border-[#141c18]/[0.08]">
            {[
              {
                num: '01',
                title: 'Application & Screening',
                desc: 'Submit your profile to an active drive. Mentors review skills and project history before shortlisting.',
              },
              {
                num: '02',
                title: 'Proctored Technical Exam',
                desc: 'Shortlisted candidates receive an 8-character passkey for timed objective and coding rounds.',
              },
              {
                num: '03',
                title: 'Interview & Rubric Marksheet',
                desc: 'Live technical interviews scored across four 25-point rubrics before final merit ranking.',
              },
              {
                num: '04',
                title: 'Squad & Project Onboarding',
                desc: 'Selected developers are provisioned into active teams with assigned milestones and code reviews.',
              },
            ].map((stage, idx) => (
              <div
                key={stage.num}
                style={{ transitionDelay: `${idx * 80}ms` }}
                className="py-7 flex items-start gap-6"
              >
                <span className="font-mono text-xs font-semibold tabular-nums text-[#234d39] pt-1">
                  {stage.num}
                </span>
                <div className="space-y-1.5">
                  <h3 className="text-base font-semibold text-[#141c18] tracking-[-0.01em]">
                    {stage.title}
                  </h3>
                  <p className="text-sm text-[#526058] leading-[1.6] max-w-[52ch]">{stage.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. OPEN RECRUITMENT DRIVES */}
      <section id="opportunities" className="bg-[#f6f7f4]">
        <div
          ref={drivesReveal.ref}
          className={`max-w-6xl mx-auto px-5 sm:px-8 py-20 sm:py-28 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            drivesReveal.visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2">
              <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#526058]">
                OPPORTUNITIES
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#141c18] tracking-[-0.03em]">
                Open Recruitment Drives
              </h2>
            </div>
            <p className="text-xs text-[#526058] max-w-[38ch] leading-relaxed">
              Select an active drive to apply. Shortlisted candidates receive exam credentials
              directly.
            </p>
          </div>

          {isLoadingDrives ? (
            <div className="rounded-xl border border-[#141c18]/[0.08] bg-white p-10 text-center text-xs text-[#526058]">
              Loading open recruitment drives...
            </div>
          ) : drives.length === 0 ? (
            <div className="rounded-xl border border-[#141c18]/[0.08] bg-white p-10 text-center space-y-2">
              <p className="text-sm font-medium text-[#141c18]">
                No open recruitment drives at the moment.
              </p>
              <p className="text-xs text-[#526058]">
                Check back soon or sign in to the Exam Portal if you already have a passkey.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#141c18]/[0.08] border-y border-[#141c18]/[0.08] bg-white rounded-xl overflow-hidden">
              {drives.map((drive) => (
                <div
                  key={drive.id}
                  className="p-6 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#eef1eb]/50 transition-colors group"
                >
                  <div className="space-y-1.5 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#526058]">
                      <span className="font-semibold text-[#234d39]">Open Drive</span>
                      {drive.closes_at && (
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3" />
                          Closes {new Date(drive.closes_at).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl text-[#141c18] tracking-[-0.02em]">
                      {drive.name}
                    </h3>
                    {drive.description && (
                      <p className="text-xs text-[#526058] leading-relaxed line-clamp-2">
                        {drive.description}
                      </p>
                    )}
                  </div>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleOpenApply(drive)}
                    className="shrink-0 self-start sm:self-center"
                  >
                    Apply Now
                    <ArrowRight className="w-3.5 h-3.5 ml-1.5 transition-transform duration-200 group-hover:translate-x-1" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. MINIMAL FOOTER */}
      <footer className="border-t border-[#141c18]/[0.08] bg-[#fafaf9]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#526058]">
          <span>Collaborators · Engineering Guild</span>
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
