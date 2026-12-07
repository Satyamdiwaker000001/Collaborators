import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users2,
  FolderKanban,
  Award,
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
  ChevronRight,
  Menu,
  X,
  Code2,
  Rocket,
  Compass,
  FileCheck2,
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
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 selection:bg-[#b7c9bd]/40">
      {/* 1. NAVBAR */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-[#234d39] to-[#2f664c] flex items-center justify-center text-white font-black text-lg shadow-sm">
              C
            </div>
            <div className="flex flex-col">
              <span className="text-base font-black tracking-tight text-slate-900 leading-none">
                COLLABORATORS
              </span>
              <span className="text-[10px] font-bold text-[#234d39] tracking-wider uppercase">
                Engineering Guild
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-bold text-slate-600">
            <a href="#about" className="hover:text-[#234d39] transition-colors">
              About
            </a>
            <a href="#pillars" className="hover:text-[#234d39] transition-colors">
              What We Do
            </a>
            <a href="#opportunities" className="hover:text-[#234d39] transition-colors">
              Opportunities
            </a>
            <Link to="/exam-portal" className="text-slate-500 hover:text-slate-800 transition-colors">
              Exam Portal
            </Link>
          </nav>

          {/* Actions */}
          <div className="hidden md:flex items-center gap-3">
            <Link to="/login">
              <Button variant="ghost" size="sm" className="text-xs font-bold text-slate-700 hover:text-[#234d39]">
                Internal Login
              </Button>
            </Link>
            <a href="#opportunities">
              <Button size="sm" className="bg-[#234d39] hover:bg-[#1a3b2c] text-white text-xs font-bold shadow-xs">
                Apply Now
              </Button>
            </a>
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-slate-600 hover:text-slate-900"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-slate-200 bg-white px-4 py-4 space-y-3">
            <a
              href="#about"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-bold text-slate-700 hover:text-[#234d39]"
            >
              About
            </a>
            <a
              href="#pillars"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-bold text-slate-700 hover:text-[#234d39]"
            >
              What We Do
            </a>
            <a
              href="#opportunities"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-bold text-slate-700 hover:text-[#234d39]"
            >
              Opportunities
            </a>
            <Link
              to="/exam-portal"
              onClick={() => setMobileMenuOpen(false)}
              className="block text-sm font-bold text-slate-500 hover:text-slate-900"
            >
              Candidate Exam Portal
            </Link>
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
              <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="outline" size="sm" className="w-full text-xs font-bold">
                  Internal Workspace Login
                </Button>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* 2. HERO SECTION */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(45%_50%_at_50%_10%,rgba(144,224,239,0.25)_0%,rgba(255,255,255,0)_100%)]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50/80 px-3 py-1 text-xs font-bold text-[#234d39] shadow-xs">
            <Sparkles className="h-3.5 w-3.5 text-sky-500" />
            <span>Collaborative Software Engineering & Recruitment Platform</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-slate-900 max-w-4xl mx-auto leading-[1.1]">
            Build Production Software in Autonomous Squads.
          </h1>

          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Collaborators is an enterprise engineering accelerator connecting aspiring developers with industry mentors. Complete real-world project milestones, peer-reviewed pull requests, and certified technical assessments.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <a href="#opportunities">
              <Button size="lg" className="bg-[#234d39] hover:bg-[#1a3b2c] text-white font-bold gap-2 text-sm shadow-md">
                <span>Explore Open Opportunities</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </a>
            <a href="#about">
              <Button variant="outline" size="lg" className="border-slate-300 text-slate-700 font-bold text-sm">
                Learn About Our Process
              </Button>
            </a>
          </div>

          {/* Social Proof Stats Banner */}
          <div className="pt-12 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto">
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
              <div className="text-2xl font-black text-slate-900">100%</div>
              <div className="text-xs font-semibold text-slate-500 mt-0.5">Project-Based Learning</div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
              <div className="text-2xl font-black text-[#234d39]">1 : 1</div>
              <div className="text-xs font-semibold text-slate-500 mt-0.5">Mentor Architecture Reviews</div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
              <div className="text-2xl font-black text-slate-900">Standard</div>
              <div className="text-xs font-semibold text-slate-500 mt-0.5">Clean Code & Git Workflows</div>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
              <div className="text-2xl font-black text-emerald-600">Strict</div>
              <div className="text-xs font-semibold text-slate-500 mt-0.5">Merit-Based Provisioning</div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. ABOUT SECTION */}
      <section id="about" className="py-20 bg-white border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#234d39]">
                <Compass className="w-4 h-4" />
                <span>Our Philosophy</span>
              </div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight leading-tight">
                Not a Bootcamp. An Engineering Ecosystem Built on Actual Deliverables.
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Traditional hiring processes rely on static resumes and artificial coding puzzles. Collaborators replaces this with authentic software development environments. Candidates solve real architectural problems, work in cross-functional agile squads, and submit production-ready code.
              </p>
              <div className="space-y-3 pt-2">
                {[
                  'Rigorous technical assessment portals with automated test evaluation',
                  'Dedicated mentorship feedback on every pull request and architecture submission',
                  'Transparent developer leaderboards measuring real velocity and code health',
                  'Direct provisioning into engineering squads upon verified candidate selection',
                ].map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="p-1 rounded-lg bg-sky-100 text-[#234d39] mt-0.5 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-semibold text-slate-700">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="rounded-2xl border border-sky-100 bg-gradient-to-br from-sky-50/50 to-white p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200/60">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full bg-rose-400" />
                    <div className="h-3 w-3 rounded-full bg-amber-400" />
                    <div className="h-3 w-3 rounded-full bg-emerald-400" />
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">collaborators-workspace</span>
                </div>
                <div className="space-y-2.5 font-mono text-xs">
                  <div className="p-3 rounded-xl bg-slate-900 text-slate-100 space-y-1">
                    <div className="text-emerald-400">✓ Assessment completed: 100/100</div>
                    <div className="text-slate-400">→ Code review approved by Lead Mentor</div>
                    <div className="text-sky-300">→ Role provisioned: DEVELOPER (Squad Alpha)</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1 text-slate-700">
                    <div className="font-bold text-slate-900">Sprint Backlog: High-Throughput Ingestion Engine</div>
                    <div className="text-xs text-slate-500">Assigned Deliverables: 4/4 Verified</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. PILLARS / WHAT WE DO */}
      <section id="pillars" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">
              The Four Pillars of Collaborators
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              How our internal workspace bridges the gap between learning and enterprise delivery.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                title: 'Structured Squads',
                desc: 'Developers operate in designated teams with Team Leaders and dedicated Mentors.',
                icon: Users2,
                color: 'text-[#234d39] bg-sky-50 border-sky-100',
              },
              {
                title: 'Task Milestones',
                desc: 'Features broken down into scoped deliverables with priority SLAs and deadlines.',
                icon: FolderKanban,
                color: 'text-indigo-600 bg-indigo-50 border-indigo-100',
              },
              {
                title: 'Code Review Rigor',
                desc: 'Mentor evaluation and automated test scoring with self-review prevention rules.',
                icon: Code2,
                color: 'text-emerald-600 bg-emerald-50 border-emerald-100',
              },
              {
                title: 'Merit Recognition',
                desc: 'Transparent leaderboards and velocity metrics recognizing genuine quality contribution.',
                icon: Award,
                color: 'text-amber-600 bg-amber-50 border-amber-100',
              },
            ].map((p, idx) => {
              const Icon = p.icon;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs hover:border-[#234d39] hover:shadow-md transition-all space-y-3"
                >
                  <div className={`h-11 w-11 rounded-xl flex items-center justify-center border ${p.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{p.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{p.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. OPEN RECRUITMENT OPPORTUNITIES */}
      <section id="opportunities" className="py-20 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#234d39]">
                <Rocket className="w-4 h-4" />
                <span>Careers & Recruitment</span>
              </div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight mt-1">
                Active Recruitment Drives
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Explore currently open cohort drives published by the Collaborators Administration.
              </p>
            </div>
            <div className="text-xs font-bold text-slate-500">
              {drives.length} Open Position{drives.length === 1 ? '' : 's'} Available
            </div>
          </div>

          {/* Drives List */}
          {isLoadingDrives ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="p-6 rounded-2xl border border-slate-200 bg-slate-50 animate-pulse h-48" />
              ))}
            </div>
          ) : drives.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center space-y-3">
              <div className="p-3 rounded-full bg-slate-100 text-slate-400">
                <FileCheck2 className="w-8 h-8" />
              </div>
              <h3 className="text-base font-bold text-slate-700">No Open Recruitment Drives</h3>
              <p className="text-xs text-slate-500 max-w-sm">
                There are no published drives accepting applications at this moment. New cohorts are published periodically by the Admin team.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {drives.map((drive) => {
                const closesDate = drive.closes_at
                  ? new Date(drive.closes_at).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'Open Rolling Admission';

                return (
                  <div
                    key={drive.id}
                    className="flex flex-col justify-between rounded-2xl border border-sky-100 bg-white p-6 shadow-xs hover:border-[#234d39] hover:shadow-md transition-all space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Accepting Applications
                        </span>
                        <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>Deadline: {closesDate}</span>
                        </div>
                      </div>

                      <h3 className="text-xl font-bold text-slate-900">{drive.name}</h3>
                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                        {drive.description || 'Full-stack collaborative engineering cohort focusing on enterprise architecture, system design, and verified team milestones.'}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                      <div className="text-[11px] text-slate-400 font-medium">
                        Drive ID: <code className="text-slate-600 font-mono">{drive.id.substring(0, 8)}</code>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleOpenApply(drive)}
                        className="bg-[#234d39] hover:bg-[#1a3b2c] text-white text-xs font-bold gap-1.5 shadow-xs"
                      >
                        <span>Apply For Position</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 6. FOOTER */}
      <footer className="border-t border-slate-200 bg-slate-900 text-slate-400 py-12 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-[#234d39] flex items-center justify-center text-white font-black text-sm">
                C
              </div>
              <span className="text-sm font-black tracking-tight text-white">COLLABORATORS</span>
            </div>

            <div className="flex flex-wrap items-center gap-6 font-semibold">
              <a href="#about" className="hover:text-white transition-colors">
                About
              </a>
              <a href="#pillars" className="hover:text-white transition-colors">
                What We Do
              </a>
              <a href="#opportunities" className="hover:text-white transition-colors">
                Recruitment
              </a>
              <Link to="/exam-portal" className="hover:text-white transition-colors">
                Exam Portal
              </Link>
              <Link to="/login" className="text-[#b7c9bd] hover:text-white transition-colors font-bold">
                Internal Portal Login
              </Link>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px]">
            <div>
              &copy; {new Date().getFullYear()} Collaborators Platform. All rights reserved. Strict RBAC enforced.
            </div>
            <div className="flex items-center gap-4 text-slate-500">
              <span>Candidate Security Isolation Active</span>
              <span>•</span>
              <span>Production Infrastructure</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Application Modal */}
      <ApplicationModal
        drive={selectedDrive}
        isOpen={isApplyModalOpen}
        onClose={() => {
          setIsApplyModalOpen(false);
          setSelectedDrive(null);
        }}
      />
    </div>
  );
};
export default LandingPage;
