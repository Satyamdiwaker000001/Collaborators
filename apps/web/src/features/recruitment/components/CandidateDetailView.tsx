import React from 'react';
import {
  Users,
  Mail,
  Phone,
  FileText,
  Download,
  ExternalLink,
  Sparkles,
  Check,
  FileCheck2,
  Award,
  ShieldCheck,
  UserCheck,
  ArrowLeft,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useApplicationATSEvaluation } from '../hooks/useRecruitment';
import { calculateCandidateATSScore } from '../utils/atsCalculator';
import type { ApplicationItem } from '../types';

interface CandidateDetailViewProps {
  application: ApplicationItem;
  onClose: () => void;
  onConfirmStatus: (targetStatus: string) => void;
  getApplicationStatusBadge: (status: string) => React.ReactNode;
}

export const CandidateDetailView: React.FC<CandidateDetailViewProps> = ({
  application: app,
  onClose,
  onConfirmStatus,
  getApplicationStatusBadge,
}) => {
  const candidate = app.candidates;
  const resumeFile = candidate?.candidate_files?.find((f: any) => f.file_kind === 'RESUME');
  const { data: serverAtsData } = useApplicationATSEvaluation(app.id);
  const clientAts = calculateCandidateATSScore(app);
  const atsResult: any = serverAtsData?.ats || clientAts;

  const handleDownloadResume = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      const response = await fetch(`/api/v1/recruitment/applications/${app.id}/resume/download`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = resumeFile?.original_filename || 'Candidate_Resume.pdf';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Error downloading resume:', err);
      alert('Could not download resume. Please try again.');
    }
  };

  const handleViewResume = () => {
    window.open(`/api/v1/recruitment/applications/${app.id}/resume/download`, '_blank');
  };

  return (
    <div className="w-full space-y-6 font-sans box-border">
      {/* Detail View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-black/[0.06] dark:border-white/10">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors cursor-pointer shadow-xs"
            title="Return to applications"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold text-[#111111] dark:text-stone-100 tracking-tight">
                {candidate?.full_name || 'Candidate Application'}
              </h1>
              {getApplicationStatusBadge(app.status)}
            </div>
            <p className="text-xs text-[#6b6b66] dark:text-zinc-400 mt-0.5">
              Application #{app.id.slice(0, 8)} • Applied for{' '}
              <span className="font-semibold text-slate-800">
                {app.recruitment_drives?.name || 'Recruitment Drive'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {app.status === 'SHORTLISTED' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Shortlisted for Assessment</span>
            </span>
          ) : app.status === 'REJECTED' || app.status === 'NOT_SELECTED' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
              <X className="w-3.5 h-3.5" />
              <span>Application Rejected</span>
            </span>
          ) : ['ASSESSMENT_PENDING', 'ASSESSMENT_COMPLETED'].includes(app.status) ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#f2f2f0] border border-black/[0.06] dark:border-white/10 text-xs font-bold text-[#111111]">
              <Award className="w-3.5 h-3.5" />
              <span>Assessment Stage Active</span>
            </span>
          ) : app.status === 'SELECTED' ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-100 border border-emerald-300 text-xs font-bold text-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Confirmed Selected Developer</span>
            </span>
          ) : (
            <>
              <button
                onClick={() => onConfirmStatus('SHORTLISTED')}
                className="px-3 py-1.5 rounded-xl border border-black/[0.1] dark:border-white/15 bg-[#f2f2f0] dark:bg-white/10 hover:bg-[#e8e8e4] text-xs font-bold text-[#111111] transition-colors cursor-pointer"
              >
                Shortlist
              </button>
              <button
                onClick={() => onConfirmStatus('REJECTED')}
                className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 transition-colors cursor-pointer"
              >
                Reject
              </button>
            </>
          )}
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {/* 4 Core Information Grid Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Candidate Info & Resume */}
        <div className="space-y-6 lg:col-span-1">
          {/* Candidate Card */}
          <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 shadow-xs border border-black/[0.06] dark:border-white/10 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-black/[0.06] dark:border-white/10">
              <h2 className="text-xs font-bold text-[#111111] dark:text-stone-100 uppercase tracking-wider flex items-center gap-2">
                <Users className="w-4 h-4 text-[#111111]" />
                <span>Candidate Profile</span>
              </h2>
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                External Candidate
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">
                  Full Name
                </span>
                <span className="font-bold text-[#111111] dark:text-stone-100 text-sm">
                  {candidate?.full_name}
                </span>
              </div>

              <div className="flex items-center gap-2 text-[#6b6b66] dark:text-zinc-300">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{candidate?.email}</span>
              </div>

              {candidate?.phone && (
                <div className="flex items-center gap-2 text-[#6b6b66] dark:text-zinc-300">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{candidate.phone}</span>
                </div>
              )}

              <div className="pt-2 border-t border-black/[0.06] dark:border-white/10">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1.5">
                  Skills & Competencies
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {candidate?.candidate_skills && candidate.candidate_skills.length > 0 ? (
                    candidate.candidate_skills.map((s: any) => (
                      <span
                        key={s.id}
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#e8e8e4] text-[#111111] border border-black/[0.1] dark:border-white/15"
                      >
                        {s.skills?.name || 'Skill'} ({s.proficiency})
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400 text-xs">No explicit skills registered</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Resume Document Card */}
          <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 shadow-xs border border-black/[0.06] dark:border-white/10 space-y-4">
            <h2 className="text-xs font-bold text-[#111111] dark:text-stone-100 uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-black/[0.06] dark:border-white/10">
              <FileText className="w-4 h-4 text-[#111111]" />
              <span>Resume Document</span>
            </h2>

            {resumeFile ? (
              <div className="space-y-3">
                <div className="flex items-start gap-3 p-3 bg-white/70 rounded-xl border border-black/[0.06] dark:border-white/10">
                  <div className="p-2 rounded-lg bg-[#e8e8e4] text-[#111111]">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#111111] dark:text-stone-100 truncate">
                      {resumeFile.original_filename}
                    </p>
                    <p className="text-[10px] text-[#6b6b66] dark:text-zinc-400">
                      {(Number(resumeFile.size_bytes) / 1024).toFixed(1)} KB • {resumeFile.mime_type}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    onClick={handleViewResume}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-black/[0.1] dark:border-white/15 bg-[#e8e8e4]/40 hover:bg-[#e8e8e4] text-xs font-bold text-[#111111] transition-colors cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View</span>
                  </button>
                  <button
                    onClick={handleDownloadResume}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4 text-center text-xs text-slate-400 bg-slate-50 rounded-xl">
                No resume file attached to this application.
              </div>
            )}
          </div>
        </div>

        {/* Right Column: ATS Evaluation, Statement & Assessment Trail */}
        <div className="space-y-6 lg:col-span-2">
          {/* Real-World ATS Scoring Breakdown Card */}
          <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 shadow-xs border border-black/[0.06] dark:border-white/10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-black/[0.06] dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#3f3f46] to-[#111111] flex items-center justify-center text-white shadow-xs">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#111111] dark:text-stone-100 flex items-center gap-2">
                    <span>Automated ATS Resume Score</span>
                    <span
                      className={`text-[10px] font-semibold tracking-[-0.02em] px-2 py-0.5 rounded-full border ${
                        atsResult.grade === 'EXCELLENT'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : atsResult.grade === 'STRONG'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : atsResult.grade === 'MODERATE'
                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {atsResult.grade} MATCH
                    </span>
                  </h2>
                  <p className="text-xs text-[#6b6b66] dark:text-zinc-400">
                    Algorithmic technical criteria assessment & documentation integrity
                    {serverAtsData?.hasParsedText && (
                      <span className="text-[10px] font-bold text-emerald-600 block mt-0.5">
                        ✓ Deep-parsed live document ({serverAtsData.resumeFilename})
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-baseline gap-1 bg-[#e8e8e4]/40 px-3 py-1.5 rounded-xl border border-black/[0.1] dark:border-white/15">
                <span className="text-2xl font-semibold tracking-[-0.02em] text-[#111111]">{atsResult.totalScore}</span>
                <span className="text-xs font-bold text-slate-400">/ 100</span>
              </div>
            </div>

            {/* Verdict Summary */}
            <p className="text-xs text-slate-700 bg-white/70 p-3 rounded-xl border border-black/[0.06] dark:border-white/10 leading-relaxed">
              <strong className="text-[#111111] dark:text-stone-100 font-semibold">Screening Verdict: </strong>
              {atsResult.verdict}
            </p>

            {/* 4 Criteria Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {atsResult.breakdown?.map((criterion: any, idx: number) => (
                <div
                  key={idx}
                  className="p-3 bg-white/80 rounded-xl border border-black/[0.06] dark:border-white/10 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">{criterion.category}</span>
                    <span className="text-xs font-medium tracking-[-0.015em] text-[#111111]">{criterion.label}</span>
                  </div>
                  {/* Progress bar */}
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#3f3f46] to-[#111111] rounded-full transition-all duration-500"
                      style={{ width: `${(criterion.awardedScore / criterion.maxScore) * 100}%` }}
                    />
                  </div>
                  <ul className="text-[11px] text-[#6b6b66] dark:text-zinc-400 space-y-0.5 pt-1">
                    {criterion.details?.map((d: string, dIdx: number) => (
                      <li key={dIdx} className="flex items-start gap-1">
                        <Check className="w-3 h-3 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {/* Matched Keywords */}
            {atsResult.matchedKeywords && atsResult.matchedKeywords.length > 0 && (
              <div className="pt-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1.5">
                  Matched Technical Keywords
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {atsResult.matchedKeywords.map((kw: string, i: number) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200"
                    >
                      +{kw}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Cover Letter / Statement */}
          <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 shadow-xs border border-black/[0.06] dark:border-white/10 space-y-3">
            <h2 className="text-xs font-bold text-[#111111] dark:text-stone-100 uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-black/[0.06] dark:border-white/10">
              <FileCheck2 className="w-4 h-4 text-[#111111]" />
              <span>Candidate Statement</span>
            </h2>
            <p className="text-xs text-[#6b6b66] dark:text-zinc-300 leading-relaxed whitespace-pre-wrap">
              {app.cover_letter || 'No custom statement submitted with this application.'}
            </p>
          </div>

          {/* Assessment & Evaluation History */}
          <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 shadow-xs border border-black/[0.06] dark:border-white/10 space-y-3">
            <h2 className="text-xs font-bold text-[#111111] dark:text-stone-100 uppercase tracking-wider flex items-center gap-2 pb-3 border-b border-black/[0.06] dark:border-white/10">
              <Award className="w-4 h-4 text-[#111111]" />
              <span>Assessment & Technical Grading</span>
            </h2>

            {app.assessment_assignments && app.assessment_assignments.length > 0 ? (
              <div className="space-y-3">
                {app.assessment_assignments.map((asm: any) => (
                  <div
                    key={asm.id}
                    className="p-3.5 bg-white/80 rounded-xl border border-black/[0.06] dark:border-white/10 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#111111] dark:text-stone-100 block">
                        {asm.assessments?.title || 'Technical Assessment'}
                      </span>
                      <span className="text-[11px] text-[#6b6b66] dark:text-zinc-400">
                        Status: <span className="font-semibold text-slate-800">{asm.status}</span>
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">
                        Exam Attempt
                      </span>
                      <span className="font-bold text-[#111111]">
                        {asm.assessment_attempts?.[0]?.status || 'Pending'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-[#6b6b66] dark:text-zinc-400 bg-white/50 rounded-xl border border-dashed border-black/[0.06] dark:border-white/10">
                No assessment assigned to this application yet.
              </div>
            )}
          </div>

          {/* Strict Internal Developer Provisioning Boundary */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-50/70 to-amber-100/50 border border-amber-200/90 text-xs space-y-2">
            <div className="flex items-center gap-2 text-amber-900 font-bold">
              <ShieldCheck className="w-4 h-4 text-amber-700" />
              <span>Internal Developer Provisioning Security Boundary</span>
            </div>
            <p className="text-[#6b6b66] dark:text-zinc-300 text-[11px] leading-relaxed">
              A candidate remains an isolated external entity. They have zero access to workspace teams,
              projects, tasks, or internal code repositories. Only upon explicit Admin Final Selection
              confirmation is a separate Developer internal user provisioned.
            </p>
            {app.selections?.provisioning_records && (
              <div className="pt-2 text-[11px] font-semibold text-emerald-800 flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <span>Provisioned Email: {app.selections.provisioning_records.official_email}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
