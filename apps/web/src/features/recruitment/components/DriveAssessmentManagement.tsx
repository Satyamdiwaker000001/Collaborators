import React, { useState, useMemo } from 'react';
import {
  Award,
  Plus,
  Upload,
  Users,
  CheckCircle2,
  Clock,
  Trash2,
  ArrowLeft,
  FileSpreadsheet,
  AlertCircle,
  UserPlus,
  Layers,
  Video,
  X,
  Download,
} from 'lucide-react';
import {
  useAssessments,
  useAssessmentAssignments,
  useInvigilations,
  useCreateAssessment,
  useUploadQuestionPaper,
  usePublishAssessment,
  useCloseAssessment,
  useAssignAssessment,
  useBulkAssignAssessment,
  useDriveShortlistedCandidates,
} from '@/features/assessments/hooks/useAssessments';
import { assessmentService } from '@/services/api/assessmentService';
import { LiveCctvSurveillanceGrid } from '@/features/assessments/components/LiveCctvSurveillanceGrid';
import { QuestionTypes, type QuestionType } from '@/types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Dialog } from '@/components/ui/Dialog';

interface QuestionDraft {
  id: string;
  questionText: string;
  questionType: QuestionType;
  options: { id: string; text: string }[];
  weightage: number;
  negativeMarks: number;
  timeLimitSeconds?: number;
  correctOptionIds: string[];
}

interface SectionDraft {
  id: string;
  title: string;
  durationMinutes: number;
  description?: string;
  questions: QuestionDraft[];
}

interface DriveAssessmentManagementProps {
  drives: any[];
  allApplications?: any[];
  onBackToOverview?: () => void;
}

export const DriveAssessmentManagement: React.FC<DriveAssessmentManagementProps> = ({
  drives,
}) => {
  // Currently active selected drive in this workspace
  const [selectedDriveId, setSelectedDriveId] = useState<string>(
    drives.length > 0 ? drives[0].id : ''
  );

  // Sub-view mode within the selected drive: 'list' | 'manual' | 'upload'
  const [mode, setMode] = useState<'list' | 'manual' | 'upload'>('list');

  // Assign Modal
  const [assigningAssessment, setAssigningAssessment] = useState<any | null>(null);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [candidateName, setCandidateName] = useState('');
  const [assignPasscode, setAssignPasscode] = useState<string | null>(null);
  const [bulkAssignResult, setBulkAssignResult] = useState<{
    assignedCount: number;
    skippedCount: number;
  } | null>(null);
  const [exportingFormat, setExportingFormat] = useState<'csv' | 'xlsx' | null>(null);
  const [assignError, setAssignError] = useState('');
  const [proctoringAssessment, setProctoringAssessment] = useState<any | null>(null);

  // Manual Creation State (Global Meta)
  const [manualTitle, setManualTitle] = useState('');
  const [manualDesc, setManualDesc] = useState('');
  const [manualInstructions, setManualInstructions] = useState(
    'Attempt all questions in each section. Sections have individual allocated time limits.'
  );
  const [passingPercentage, setPassingPercentage] = useState(50);
  const [formError, setFormError] = useState('');

  // Hierarchical Sections with section-wise questions
  const [sections, setSections] = useState<SectionDraft[]>([
    {
      id: 'sec_1',
      title: 'Section A: General Aptitude & Core Concepts',
      durationMinutes: 30,
      description: '',
      questions: [],
    },
  ]);

  // Upload Form State
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadFormat, setUploadFormat] = useState<'json' | 'structured_text' | 'csv'>('json');
  const [uploadDuration, setUploadDuration] = useState(60);
  const [uploadPassing, setUploadPassing] = useState(50);
  const [uploadContent, setUploadContent] = useState('');
  const [uploadError, setUploadError] = useState('');

  // API Queries & Mutations
  const { data: rawAssessments, refetch: refetchAssessments } = useAssessments();
  const assessments: any[] = (rawAssessments?.data as any[]) || [];

  const { data: rawAssignments, refetch: refetchAssignments } = useAssessmentAssignments();
  const assignments: any[] = rawAssignments?.data || [];

  const { data: invigilationsData } = useInvigilations();
  const invigilations = invigilationsData?.data || [];

  const { data: shortlistedData, refetch: refetchShortlisted } = useDriveShortlistedCandidates(selectedDriveId);
  const shortlistedCandidates = shortlistedData?.candidates || [];

  const { mutate: createAssessment, isPending: isCreating } = useCreateAssessment();
  const { mutate: uploadPaper, isPending: isUploading } = useUploadQuestionPaper();
  const { mutate: publishAssessment, isPending: isPublishing } = usePublishAssessment();
  const { mutate: closeAssessment, isPending: isClosing } = useCloseAssessment();
  const { mutate: assignAssessment, isPending: isAssigning } = useAssignAssessment();
  const { mutate: bulkAssignAssessment, isPending: isBulkAssigning } = useBulkAssignAssessment();

  const handleExportPasskeys = async (assessmentId: string, format: 'csv' | 'xlsx') => {
    try {
      setExportingFormat(format);
      await assessmentService.downloadPasskeysFile(assessmentId, format);
    } catch (err: any) {
      alert(err?.message || `Failed to export ${format.toUpperCase()} passkeys.`);
    } finally {
      setExportingFormat(null);
    }
  };

  // Active Drive Object
  const currentDrive = useMemo(() => {
    return drives.find((d) => d.id === selectedDriveId) || drives[0];
  }, [drives, selectedDriveId]);

  // Assessments associated with current selected drive (or all assessments)
  const driveAssessments = useMemo(() => {
    if (!selectedDriveId) return assessments;
    return assessments.filter((a) => !a.driveId || a.driveId === selectedDriveId);
  }, [assessments, selectedDriveId]);

  // Derived totals from sections
  const totalDurationMinutes = useMemo(() => {
    return sections.reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0);
  }, [sections]);

  const totalCalculatedMarks = useMemo(() => {
    return sections.reduce((secSum, s) => {
      const qSum = s.questions.reduce((sum, q) => sum + (Number(q.weightage) || 0), 0);
      return secSum + qSum;
    }, 0);
  }, [sections]);

  const totalQuestionsCount = useMemo(() => {
    return sections.reduce((sum, s) => sum + s.questions.length, 0);
  }, [sections]);

  // Section Management Handlers
  const handleAddSection = () => {
    const nextCode = String.fromCharCode(65 + sections.length);
    const newSection: SectionDraft = {
      id: `sec_${Date.now()}`,
      title: `Section ${nextCode}: New Section`,
      durationMinutes: 30,
      questions: [
        {
          id: `q_${Date.now()}`,
          questionText: 'Question 1: ',
          questionType: QuestionTypes.SINGLE_CHOICE,
          options: [
            { id: 'A', text: 'Option A' },
            { id: 'B', text: 'Option B' },
            { id: 'C', text: 'Option C' },
            { id: 'D', text: 'Option D' },
          ],
          weightage: 4,
          negativeMarks: 1,
          timeLimitSeconds: 60,
          correctOptionIds: ['A'],
        },
      ],
    };
    setSections([...sections, newSection]);
  };

  const handleRemoveSection = (sectionIndex: number) => {
    if (sections.length <= 1) {
      alert('Assessment must contain at least one section.');
      return;
    }
    setSections(sections.filter((_, idx) => idx !== sectionIndex));
  };

  const handleUpdateSection = (sectionIndex: number, patch: Partial<SectionDraft>) => {
    const updated = [...sections];
    updated[sectionIndex] = { ...updated[sectionIndex], ...patch };
    setSections(updated);
  };

  // Question Management Handlers within a Section
  const handleAddQuestionToSection = (sectionIndex: number) => {
    const targetSection = sections[sectionIndex];
    const nextQNum = targetSection.questions.length + 1;
    const newQuestion: QuestionDraft = {
      id: `q_${Date.now()}`,
      questionText: `Question ${nextQNum}: `,
      questionType: QuestionTypes.SINGLE_CHOICE,
      options: [
        { id: 'A', text: 'Option A' },
        { id: 'B', text: 'Option B' },
        { id: 'C', text: 'Option C' },
        { id: 'D', text: 'Option D' },
      ],
      weightage: 5,
      negativeMarks: 1,
      timeLimitSeconds: 60,
      correctOptionIds: ['A'],
    };

    const updated = [...sections];
    updated[sectionIndex] = {
      ...targetSection,
      questions: [...targetSection.questions, newQuestion],
    };
    setSections(updated);
  };

  const handleRemoveQuestionFromSection = (sectionIndex: number, questionIndex: number) => {
    const targetSection = sections[sectionIndex];
    if (targetSection.questions.length <= 1) {
      alert('Each section must contain at least 1 question.');
      return;
    }
    const updatedQuestions = targetSection.questions.filter((_, idx) => idx !== questionIndex);
    const updated = [...sections];
    updated[sectionIndex] = { ...targetSection, questions: updatedQuestions };
    setSections(updated);
  };

  const handleUpdateQuestionInSection = (
    sectionIndex: number,
    questionIndex: number,
    patch: Partial<QuestionDraft>
  ) => {
    const updated = [...sections];
    const targetSection = updated[sectionIndex];
    const updatedQuestions = [...targetSection.questions];
    updatedQuestions[questionIndex] = { ...updatedQuestions[questionIndex], ...patch };
    updated[sectionIndex] = { ...targetSection, questions: updatedQuestions };
    setSections(updated);
  };

  // Manual Form Submission
  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) {
      setFormError('Assessment title is required.');
      return;
    }

    if (sections.length === 0) {
      setFormError('At least one section must be configured.');
      return;
    }

    // Flatten and validate questions across all sections
    const flattenedQuestions: any[] = [];
    let globalOrder = 1;

    for (let sIdx = 0; sIdx < sections.length; sIdx++) {
      const sec = sections[sIdx];
      if (!sec.title.trim()) {
        setFormError(`Section #${sIdx + 1} name/title cannot be empty.`);
        return;
      }
      if (sec.durationMinutes <= 0) {
        setFormError(`Section #${sIdx + 1} duration must be greater than 0 minutes.`);
        return;
      }
      if (sec.questions.length === 0) {
        setFormError(`Section "${sec.title}" has no questions. Please add at least 1 question.`);
        return;
      }

      for (let qIdx = 0; qIdx < sec.questions.length; qIdx++) {
        const q = sec.questions[qIdx];
        if (!q.questionText.trim()) {
          setFormError(`[${sec.title}] Question #${qIdx + 1} prompt cannot be empty.`);
          return;
        }
        if (q.weightage <= 0) {
          setFormError(`[${sec.title}] Question #${qIdx + 1} positive marks must be > 0.`);
          return;
        }
        if (q.correctOptionIds.length === 0) {
          setFormError(`[${sec.title}] Question #${qIdx + 1} must have at least one correct option configured.`);
          return;
        }

        flattenedQuestions.push({
          sectionTitle: sec.title.trim(),
          questionText: q.questionText,
          questionType: q.questionType,
          options: q.options,
          order: globalOrder++,
          weightage: Number(q.weightage),
          negativeMarks: Number(q.negativeMarks) || 0,
          timeLimitSeconds: q.timeLimitSeconds,
          correctOptionIds: q.correctOptionIds,
        });
      }
    }

    setFormError('');
    createAssessment(
      {
        title: manualTitle.trim(),
        description: manualDesc.trim() || undefined,
        instructions: manualInstructions.trim() || undefined,
        driveId: selectedDriveId || undefined,
        durationMinutes: totalDurationMinutes || 60,
        passingPercentage,
        sections: sections.map((sec, idx) => ({
          title: sec.title.trim(),
          timeLimitMinutes: Number(sec.durationMinutes) || undefined,
          sequenceNo: idx + 1,
        })),
        questions: flattenedQuestions,
      },
      {
        onSuccess: () => {
          setMode('list');
          setManualTitle('');
          setManualDesc('');
          refetchAssessments();
        },
        onError: (err: any) => {
          setFormError(err.message || 'Failed to create assessment.');
        },
      }
    );
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim() || !uploadContent.trim()) {
      setUploadError('Title and file content are required.');
      return;
    }
    setUploadError('');
    uploadPaper(
      {
        title: uploadTitle.trim(),
        rawContent: uploadContent,
        format: uploadFormat,
        driveId: selectedDriveId || undefined,
        durationMinutes: uploadDuration,
        passingPercentage: uploadPassing,
      },
      {
        onSuccess: () => {
          setMode('list');
          setUploadTitle('');
          refetchAssessments();
        },
        onError: (err: any) => {
          setUploadError(err.message || 'Failed to upload question paper.');
        },
      }
    );
  };

  const handlePublish = (assessmentId: string) => {
    publishAssessment(assessmentId, {
      onSuccess: () => {
        refetchAssessments();
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Drive Selection Ribbon */}
      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-4 sm:p-5 border border-black/[0.06] dark:border-white/10 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[#111111]" />
            <h2 className="text-base font-bold text-[#111111] dark:text-stone-100">
              Drive Assessment & Examination Designer
            </h2>
          </div>
          <p className="text-xs text-[#6b6b66] dark:text-zinc-400">
            Select a recruitment drive to configure section-wise exams for its shortlisted candidates.
          </p>
        </div>

        {/* Drive Selector */}
        <div className="flex items-center gap-3">
          <div className="min-w-[220px]">
            <Select
              value={selectedDriveId}
              onChange={(e) => {
                setSelectedDriveId(e.target.value);
                setMode('list');
              }}
              options={drives.map((d) => ({
                label: `Drive: ${d.name} (${d.status})`,
                value: d.id,
              }))}
            />
          </div>

          {mode === 'list' && (
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setMode('manual')}
                className="whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 mr-1" />
                Create Exam (Sections)
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setMode('upload')}
                className="whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 mr-1" />
                Upload Paper (File)
              </Button>
            </div>
          )}

          {mode !== 'list' && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMode('list')}
              className="cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 mr-1" />
              Back to Drive Exams
            </Button>
          )}
        </div>
      </div>

      {/* 2. Shortlisted Candidates Overview Card for the Selected Drive */}
      <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-4 border border-black/[0.06] dark:border-white/10 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-gradient-to-r from-sky-50/50 via-white to-sky-50/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#e8e8e4] flex items-center justify-center text-[#111111] font-bold">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[#111111] dark:text-stone-100">{currentDrive?.name || 'Selected Drive'}</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                {currentDrive?.status || 'ACTIVE'}
              </span>
            </div>
            <p className="text-xs text-[#6b6b66] dark:text-zinc-400">
              Shortlisted Candidates Qualified for Assessment Round:{' '}
              <strong className="text-[#111111] font-bold">{shortlistedCandidates.length}</strong>
            </p>
          </div>
        </div>

        {shortlistedCandidates.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {shortlistedCandidates.slice(0, 3).map((c: any) => (
              <span
                key={c.candidateId}
                className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-black/[0.1] dark:border-white/15 text-slate-700"
              >
                {c.fullName}
              </span>
            ))}
            {shortlistedCandidates.length > 3 && (
              <span className="text-[11px] font-bold text-slate-400">
                +{shortlistedCandidates.length - 3} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* 3. SUB-VIEW: LIST ASSESSMENTS & ASSIGN */}
      {mode === 'list' && (
        <div className="space-y-4">
          <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-black/[0.06] dark:border-white/10 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#111111] dark:text-stone-100">
                  Assessments for {currentDrive?.name || 'Drive'}
                </h3>
                <p className="text-xs text-[#6b6b66] dark:text-zinc-400">
                  Manage exam question papers, review section time limits & marks, publish, and assign to qualified candidates.
                </p>
              </div>
              <span className="text-xs font-bold text-[#111111] bg-[#f2f2f0] dark:bg-white/10 px-2.5 py-1 rounded-full border border-black/[0.1] dark:border-white/15">
                {driveAssessments.length} Configured
              </span>
            </div>

            {driveAssessments.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <Award className="w-10 h-10 text-slate-300 mx-auto" />
                <h4 className="text-sm font-bold text-slate-800">
                  No assessments configured for this drive yet
                </h4>
                <p className="text-xs text-[#6b6b66] dark:text-zinc-400 max-w-md mx-auto">
                  Create section-wise question papers (Section A, Section B with independent timings) or upload via JSON/CSV.
                </p>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <Button variant="primary" size="sm" onClick={() => setMode('manual')}>
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    Create Section-Wise Exam
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => setMode('upload')}>
                    <Upload className="w-3.5 h-3.5 mr-1" />
                    Upload File
                  </Button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-black/[0.06] dark:border-white/10 bg-[#f7f7f5] dark:bg-white/[0.04] text-[11px] font-semibold text-[#6b6b66] dark:text-zinc-400 uppercase tracking-wider">
                      <th className="py-3 px-5">Assessment Title</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Questions</th>
                      <th className="py-3 px-4">Total Marks</th>
                      <th className="py-3 px-4">Duration</th>
                      <th className="py-3 px-4">Pass %</th>
                      <th className="py-3 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e8e8e4]/40 text-xs text-slate-700">
                    {driveAssessments.map((a) => (
                      <tr key={a.id} className="hover:bg-white/80 transition-colors">
                        <td className="py-3 px-5 font-bold text-[#111111] dark:text-stone-100">
                          <div>{a.title}</div>
                          {a.description && (
                            <div className="text-[11px] font-normal text-slate-400 line-clamp-1">{a.description}</div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                              a.status === 'PUBLISHED'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {a.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800">
                          {a.questionCount || a.questions?.length || 0} Questions
                        </td>
                        <td className="py-3 px-4 font-semibold tracking-[-0.02em] text-[#111111] dark:text-stone-100">
                          {a.totalMarks || 0} pts
                        </td>
                        <td className="py-3 px-4 text-[#6b6b66] dark:text-zinc-300">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            {a.durationMinutes} min
                          </span>
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-700">
                          {a.passingPercentage}%
                        </td>
                        <td className="py-3 px-5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {a.status === 'DRAFT' && (
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => handlePublish(a.id)}
                                disabled={isPublishing}
                                className="cursor-pointer"
                              >
                                Publish
                              </Button>
                            )}

                            {a.status === 'PUBLISHED' && (
                              <>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => setProctoringAssessment(a)}
                                  className="cursor-pointer border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100"
                                >
                                  <Video className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                                  Live Proctoring
                                  {(() => {
                                    const examAssignIds = new Set(
                                      assignments.filter((asgn) => asgn.assessmentId === a.id).map((asgn) => asgn.id)
                                    );
                                    const liveCount = invigilations.filter((s) => examAssignIds.has(s.assignmentId)).length;
                                    return liveCount > 0 ? (
                                      <span className="ml-1.5 px-1.5 py-0.2 rounded-full bg-emerald-600 text-white text-[10px] font-bold">
                                        {liveCount}
                                      </span>
                                    ) : null;
                                  })()}
                                </Button>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    setAssigningAssessment(a);
                                    setSelectedCandidateId('');
                                    setCandidateEmail('');
                                    setCandidateName('');
                                    setAssignPasscode(null);
                                    setBulkAssignResult(null);
                                    setAssignError('');
                                  }}
                                  className="cursor-pointer"
                                >
                                  <UserPlus className="w-3.5 h-3.5 mr-1" />
                                  Assign Shortlisted
                                </Button>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    if (
                                      window.confirm(
                                        `End "${a.title}"? This will archive the exam and automatically close the associated recruitment drive.`
                                      )
                                    ) {
                                      closeAssessment({ id: a.id, driveId: selectedDriveId });
                                    }
                                  }}
                                  disabled={isClosing}
                                  className="cursor-pointer border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100"
                                >
                                  End Exam
                                </Button>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  const res = await fetch(`/api/v1/assessments/${a.id}/export-results-xlsx`, {
                                    headers: {
                                      Authorization: `Bearer ${localStorage.getItem('auth_token') || ''}`,
                                    },
                                    credentials: 'include',
                                  });
                                  if (!res.ok) throw new Error('Export failed');
                                  const blob = await res.blob();
                                  const url = window.URL.createObjectURL(blob);
                                  const link = document.createElement('a');
                                  link.href = url;
                                  link.download = `assessment-results-${a.id}.xlsx`;
                                  document.body.appendChild(link);
                                  link.click();
                                  link.remove();
                                  window.URL.revokeObjectURL(url);
                                } catch {
                                  alert('Failed to export results XLSX.');
                                }
                              }}
                              className="p-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center gap-1 text-xs cursor-pointer"
                              title="Export Results XLSX"
                            >
                              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Assigned Candidate Passcodes & Exam Portal Registry */}
          <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] shadow-xs overflow-hidden">
            <div className="p-4 border-b border-black/[0.06] dark:border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#111111] dark:text-stone-100 flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#111111]" />
                  <span>Assigned Candidate Exam Passkeys & Access Codes</span>
                </h3>
                <p className="text-xs text-[#6b6b66] dark:text-zinc-400">
                  Candidate logs into <code className="bg-[#f2f2f0] text-[#111111] px-1.5 py-0.5 rounded font-mono font-bold">/exam-portal</code> using their registered email and secure passkey.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {assignments.length > 0 && (
                  <>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={exportingFormat !== null}
                      onClick={() => handleExportPasskeys('all', 'xlsx')}
                      className="cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-[#111111]" />
                      {exportingFormat === 'xlsx' ? 'Exporting...' : 'Download Excel (.xlsx)'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={exportingFormat !== null}
                      onClick={() => handleExportPasskeys('all', 'csv')}
                      className="cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 mr-1.5" />
                      {exportingFormat === 'csv' ? 'Exporting...' : 'Download CSV'}
                    </Button>
                  </>
                )}
                <span className="text-xs font-bold text-[#111111] bg-[#f2f2f0] dark:bg-white/10 px-2.5 py-1 rounded-full border border-black/[0.1] dark:border-white/15">
                  {assignments.length} Assigned Candidates
                </span>
              </div>
            </div>

            {assignments.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                No candidates assigned yet. Click "Assign Shortlisted" on any published exam above to generate an access passkey.
              </div>
            ) : (
              <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-black/[0.06] dark:border-white/10 bg-[#f7f7f5] dark:bg-white/[0.04] text-[11px] font-semibold text-[#6b6b66] dark:text-zinc-400 uppercase tracking-wider">
                      <th className="py-3 px-5">Candidate</th>
                      <th className="py-3 px-4">Exam Access Passkey</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Assigned At</th>
                      <th className="py-3 px-5 text-right">Portal Link</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e8e8e4]/40 text-xs text-slate-700">
                    {assignments.map((asgn: any) => (
                      <tr key={asgn.id} className="hover:bg-white/80 transition-colors">
                        <td className="py-3 px-5 font-bold text-[#111111] dark:text-stone-100">
                          <div>{asgn.candidateName}</div>
                          <div className="text-[11px] font-normal text-slate-400 font-mono">{asgn.candidateEmail}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-xs font-semibold tracking-[-0.02em] tracking-wider bg-[#f2f2f0] text-[#111111] border border-black/[0.06] dark:border-white/10 px-2.5 py-1 rounded-lg">
                            {asgn.accessPasscode}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                              asgn.status === 'SUBMITTED'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : asgn.status === 'IN_PROGRESS'
                                ? 'bg-[#f2f2f0] text-[#111111] border-black/[0.06] dark:border-white/10'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {asgn.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-[#6b6b66] dark:text-zinc-400">
                          {new Date(asgn.assignedAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-5 text-right">
                          <button
                            onClick={() => window.open('/exam-portal', '_blank')}
                            className="px-2.5 py-1 rounded text-xs font-bold text-[#111111] bg-[#f2f2f0] hover:bg-[#e8e8e4] border border-black/[0.06] dark:border-white/10 cursor-pointer"
                          >
                            Open /exam-portal ➔
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. SUB-VIEW: SECTION-WISE ASSESSMENT DESIGNER */}
      {mode === 'manual' && (
        <form onSubmit={handleManualSubmit} className="space-y-6">
          {formError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Assessment Meta & Global Rules */}
          <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 shadow-xs space-y-4">
            <div className="border-b border-black/[0.06] dark:border-white/10 pb-3">
              <h3 className="text-sm font-bold text-[#111111] dark:text-stone-100">
                1. General Exam Configuration ({currentDrive?.name})
              </h3>
              <p className="text-xs text-[#6b6b66] dark:text-zinc-400">
                Define the overall title, passing benchmark, instructions, and view calculated section duration.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Assessment Title"
                placeholder="e.g. Technical & Core Architecture Examination 2026"
                required
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
              />
              <Input
                label="Short Description"
                placeholder="e.g. Round 1 recruitment screening exam for shortlisted candidates"
                value={manualDesc}
                onChange={(e) => setManualDesc(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-center">
                <span className="text-[10px] font-bold text-[#6b6b66] dark:text-zinc-400 uppercase tracking-wider">
                  Total Exam Duration
                </span>
                <span className="text-lg font-bold text-slate-800 flex items-center gap-1.5 mt-0.5">
                  <Clock className="w-4 h-4 text-[#111111]" />
                  {totalDurationMinutes} Minutes ({sections.length} Sections)
                </span>
              </div>

              <Input
                label="Passing Benchmark (%)"
                type="number"
                min={1}
                max={100}
                required
                value={passingPercentage}
                onChange={(e) => setPassingPercentage(parseFloat(e.target.value) || 50)}
              />

              <div className="p-3 rounded-xl bg-[#e8e8e4]/40 border border-black/[0.1] dark:border-white/15 flex flex-col justify-center">
                <span className="text-[10px] font-bold text-[#111111] uppercase tracking-wider">
                  Derived Total Marks
                </span>
                <span className="text-xl font-semibold tracking-[-0.02em] text-[#111111]">
                  {totalCalculatedMarks} pts ({totalQuestionsCount} Qs)
                </span>
              </div>
            </div>

            <Textarea
              label="Candidate Instructions"
              rows={2}
              value={manualInstructions}
              onChange={(e) => setManualInstructions(e.target.value)}
            />
          </div>

          {/* Section-Wise Container */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#111111] dark:text-stone-100 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-[#111111]" />
                  <span>Exam Sections ({sections.length} Configured)</span>
                </h3>
                <p className="text-xs text-[#6b6b66] dark:text-zinc-400">
                  Each section (e.g. Section A, Section B) has its own Name, Duration, and independent Questions.
                </p>
              </div>
              <Button type="button" variant="primary" size="sm" onClick={handleAddSection}>
                <Plus className="w-3.5 h-3.5 mr-1" />
                Add New Section
              </Button>
            </div>

            {/* Render Each Section as an Independent Card Container */}
            {sections.map((section, sIdx) => {
              const secMarks = section.questions.reduce((sum, q) => sum + (Number(q.weightage) || 0), 0);
              return (
                <div
                  key={section.id}
                  className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] border-2 border-black/[0.1] dark:border-white/15/70 p-5 shadow-xs space-y-5 bg-gradient-to-b from-white to-sky-50/20"
                >
                  {/* Section Header Controls */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-black/[0.06] dark:border-white/10">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-[#111111] text-white text-xs font-semibold tracking-[-0.02em] flex items-center justify-center">
                        {String.fromCharCode(65 + sIdx)}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-[#111111] dark:text-stone-100">
                          Section {String.fromCharCode(65 + sIdx)} Configuration
                        </h4>
                        <span className="text-[11px] text-[#6b6b66] dark:text-zinc-400">
                          {section.questions.length} Questions • {secMarks} Total Section Marks
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => handleAddQuestionToSection(sIdx)}
                        className="cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 mr-1" />
                        Add Question in this Section
                      </Button>
                      <button
                        type="button"
                        onClick={() => handleRemoveSection(sIdx)}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Delete entire section"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Section Meta Inputs: Name & Section Duration */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#f2f2f0]/70 dark:bg-white/[0.06] p-3.5 rounded-xl border border-black/[0.1] dark:border-white/15/60">
                    <div className="sm:col-span-2">
                      <Input
                        label="Section Name / Title"
                        placeholder="e.g. Section A: Quantitative Aptitude & Reasoning"
                        required
                        value={section.title}
                        onChange={(e) => handleUpdateSection(sIdx, { title: e.target.value })}
                      />
                    </div>
                    <div>
                      <Input
                        label="Section Time Duration (Minutes)"
                        type="number"
                        min={1}
                        required
                        value={section.durationMinutes}
                        onChange={(e) =>
                          handleUpdateSection(sIdx, {
                            durationMinutes: parseInt(e.target.value, 10) || 30,
                          })
                        }
                      />
                    </div>
                  </div>

                  {/* Questions List Inside This Section */}
                  <div className="space-y-4 pt-1">
                    <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                      Questions in {section.title || `Section ${String.fromCharCode(65 + sIdx)}`}:
                    </h5>

                    {section.questions.map((q, qIdx) => (
                      <div
                        key={q.id}
                        className="bg-white rounded-xl border border-black/[0.06] dark:border-white/10 p-4 shadow-2xs space-y-4"
                      >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                          <span className="text-xs font-bold text-[#111111] flex items-center gap-1.5">
                            <span>Q{qIdx + 1}.</span>
                            <span className="text-[#6b6b66] dark:text-zinc-400 font-normal">
                              ({section.title || `Section ${String.fromCharCode(65 + sIdx)}`})
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveQuestionFromSection(sIdx, qIdx)}
                            className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                            title="Remove question"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Question Prompt */}
                        <Input
                          label="Question Problem Statement / Prompt"
                          placeholder="Type question description..."
                          required
                          value={q.questionText}
                          onChange={(e) =>
                            handleUpdateQuestionInSection(sIdx, qIdx, { questionText: e.target.value })
                          }
                        />

                        {/* Marking, Timing & Type Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-full border border-slate-200">
                          <Input
                            label="Positive Marks (+)"
                            type="number"
                            step="0.25"
                            min="0.25"
                            value={q.weightage}
                            onChange={(e) =>
                              handleUpdateQuestionInSection(sIdx, qIdx, {
                                weightage: parseFloat(e.target.value) || 1,
                              })
                            }
                          />
                          <Input
                            label="Negative Penalty Marks (-)"
                            type="number"
                            step="0.25"
                            min="0"
                            value={q.negativeMarks}
                            onChange={(e) =>
                              handleUpdateQuestionInSection(sIdx, qIdx, {
                                negativeMarks: parseFloat(e.target.value) || 0,
                              })
                            }
                          />
                          <Input
                            label="Per-Question Timer (Sec, Opt)"
                            type="number"
                            min={0}
                            placeholder="e.g. 60 (0 for none)"
                            value={q.timeLimitSeconds || ''}
                            onChange={(e) =>
                              handleUpdateQuestionInSection(sIdx, qIdx, {
                                timeLimitSeconds: parseInt(e.target.value, 10) || undefined,
                              })
                            }
                          />
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Question Type
                            </label>
                            <Select
                              value={q.questionType}
                              onChange={(e) => {
                                const newType = e.target.value as QuestionType;
                                handleUpdateQuestionInSection(sIdx, qIdx, {
                                  questionType: newType,
                                  correctOptionIds:
                                    newType === QuestionTypes.SINGLE_CHOICE
                                      ? [q.options[0].id]
                                      : q.correctOptionIds,
                                });
                              }}
                              options={[
                                { label: 'Single Choice (MCQ)', value: QuestionTypes.SINGLE_CHOICE },
                                { label: 'Multiple Choice (MCQ)', value: QuestionTypes.MULTIPLE_CHOICE },
                              ]}
                            />
                          </div>
                        </div>

                        {/* Options & Answer Selection */}
                        <div className="space-y-2 pt-1">
                          <label className="text-[11px] font-semibold text-slate-700 block">
                            Options & Correct Answer Selection:
                          </label>
                          <div className="space-y-2">
                            {q.options.map((opt, oIdx) => {
                              const isCorrect = q.correctOptionIds.includes(opt.id);
                              return (
                                <div key={opt.id} className="flex items-center gap-3">
                                  <input
                                    type={q.questionType === QuestionTypes.SINGLE_CHOICE ? 'radio' : 'checkbox'}
                                    name={`ans_${q.id}`}
                                    checked={isCorrect}
                                    onChange={() => {
                                      if (q.questionType === QuestionTypes.SINGLE_CHOICE) {
                                        handleUpdateQuestionInSection(sIdx, qIdx, { correctOptionIds: [opt.id] });
                                      } else {
                                        const nextList = isCorrect
                                          ? q.correctOptionIds.filter((id) => id !== opt.id)
                                          : [...q.correctOptionIds, opt.id];
                                        handleUpdateQuestionInSection(sIdx, qIdx, {
                                          correctOptionIds: nextList.length > 0 ? nextList : [opt.id],
                                        });
                                      }
                                    }}
                                    className="h-4 w-4 text-[#111111] focus:ring-[#111111] rounded"
                                  />
                                  <span className="font-mono text-xs font-bold text-[#6b6b66] dark:text-zinc-400">{opt.id})</span>
                                  <Input
                                    className="flex-1"
                                    value={opt.text}
                                    onChange={(e) => {
                                      const newOpts = [...q.options];
                                      newOpts[oIdx] = { ...newOpts[oIdx], text: e.target.value };
                                      handleUpdateQuestionInSection(sIdx, qIdx, { options: newOpts });
                                    }}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-black/[0.06] dark:border-white/10">
            <Button type="button" variant="secondary" onClick={() => setMode('list')}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isCreating}>
              Save Section-Wise Assessment for {currentDrive?.name}
            </Button>
          </div>
        </form>
      )}

      {/* 5. SUB-VIEW: UPLOAD QUESTION PAPER */}
      {mode === 'upload' && (
        <form onSubmit={handleUploadSubmit} className="space-y-6">
          {uploadError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          <div className="rounded-3xl border border-black/[0.05] dark:border-white/10 bg-white dark:bg-[#161619] p-5 shadow-xs space-y-4">
            <div className="border-b border-black/[0.06] dark:border-white/10 pb-3">
              <h3 className="text-sm font-bold text-[#111111] dark:text-stone-100">
                Upload Question Paper File ({currentDrive?.name})
              </h3>
              <p className="text-xs text-[#6b6b66] dark:text-zinc-400">
                Upload using standard JSON, CSV, or structured text formats with pre-grouped sections, individual section timings, positive weightage and negative markings.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Assessment Title"
                placeholder="e.g. Uploaded Technical Paper 2026"
                required
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
              />
              <Select
                label="File / Format"
                value={uploadFormat}
                onChange={(e) => setUploadFormat(e.target.value as any)}
                options={[
                  { label: 'JSON Format (Sections & Questions)', value: 'json' },
                  { label: 'CSV Table (Spreadsheet)', value: 'csv' },
                  { label: 'Structured Text', value: 'structured_text' },
                ]}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Total Duration (Minutes)"
                type="number"
                min={5}
                required
                value={uploadDuration}
                onChange={(e) => setUploadDuration(parseInt(e.target.value, 10) || 60)}
              />
              <Input
                label="Passing Percentage (%)"
                type="number"
                min={1}
                max={100}
                required
                value={uploadPassing}
                onChange={(e) => setUploadPassing(parseFloat(e.target.value) || 50)}
              />
            </div>

            <Textarea
              label="Question Paper Data / File Content"
              rows={12}
              className="font-mono text-xs"
              value={uploadContent}
              onChange={(e) => setUploadContent(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-black/[0.06] dark:border-white/10">
            <Button type="button" variant="secondary" onClick={() => setMode('list')}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isUploading}>
              Parse & Save Question Paper
            </Button>
          </div>
        </form>
      )}

      {/* 6. ASSIGN CANDIDATE MODAL */}
      {assigningAssessment && (
        <Dialog
          isOpen={Boolean(assigningAssessment)}
          onClose={() => setAssigningAssessment(null)}
          title={`Assign Assessment: ${assigningAssessment.title}`}
          description={`Grant exam access to a candidate shortlisted in ${currentDrive?.name}.`}
        >
          {bulkAssignResult ? (
            <div className="space-y-4 py-2">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <h4 className="text-sm font-bold text-emerald-900">
                  Bulk Passkeys Generated!
                </h4>
                <p className="text-xs text-emerald-800">
                  <strong>{bulkAssignResult.assignedCount}</strong> new candidate passkeys generated
                  {bulkAssignResult.skippedCount > 0 && (
                    <> ({bulkAssignResult.skippedCount} already assigned/skipped)</>
                  )}.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={exportingFormat !== null}
                    onClick={() => handleExportPasskeys(assigningAssessment.id, 'xlsx')}
                    className="cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5" />
                    {exportingFormat === 'xlsx' ? 'Downloading...' : 'Download Excel (.xlsx)'}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={exportingFormat !== null}
                    onClick={() => handleExportPasskeys(assigningAssessment.id, 'csv')}
                    className="cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 mr-1.5" />
                    {exportingFormat === 'csv' ? 'Downloading...' : 'Download CSV (.csv)'}
                  </Button>
                </div>
              </div>
              <div className="flex justify-end">
                <Button variant="outline" onClick={() => setAssigningAssessment(null)}>
                  Done
                </Button>
              </div>
            </div>
          ) : assignPasscode ? (
            <div className="space-y-4 py-2">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <h4 className="text-sm font-bold text-emerald-900">
                  Candidate Assigned to Exam Successfully!
                </h4>
                <p className="text-xs text-emerald-700">
                  Share these credentials with the candidate:
                </p>
                <div className="bg-white p-3 rounded-lg border border-emerald-300 font-mono text-sm font-bold text-[#111111] inline-block px-6">
                  {assignPasscode}
                </div>
                <p className="text-[11px] text-[#6b6b66] dark:text-zinc-400">
                  Exam Portal URL: <strong className="text-slate-800">/exam-portal</strong>
                </p>
              </div>
              <div className="flex justify-end">
                <Button variant="primary" onClick={() => setAssigningAssessment(null)}>
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setAssignError('');
                assignAssessment(
                  {
                    assessmentId: assigningAssessment.id,
                    candidateEmail: candidateEmail.trim(),
                    candidateName: candidateName.trim(),
                  },
                  {
                    onSuccess: (res) => {
                      setAssignPasscode(res.data.accessPasscode);
                      refetchAssignments();
                      refetchShortlisted();
                    },
                    onError: (err: any) => {
                      setAssignError(err.message || 'Failed to assign candidate.');
                    },
                  }
                );
              }}
              className="space-y-4 py-2"
            >
              {shortlistedCandidates.length > 0 && (() => {
                const unassignedList = shortlistedCandidates.filter(
                  (c: any) =>
                    !c.assignedAssessments?.some(
                      (asm: any) => asm.assessmentId === assigningAssessment?.id
                    )
                );
                return (
                  <div className="p-3.5 rounded-xl bg-[#f2f2f0] border border-black/[0.06] dark:border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#111111]">
                          Bulk Auto-Generate Passkeys
                        </p>
                        <p className="text-[11px] text-[#6b6b66]">
                          Generate passkeys for all {unassignedList.length} unassigned shortlisted candidates at once and export Excel/CSV.
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={isBulkAssigning || unassignedList.length === 0}
                        onClick={() => {
                          setAssignError('');
                          bulkAssignAssessment(
                            {
                              assessmentId: assigningAssessment.id,
                              driveId: selectedDriveId,
                            },
                            {
                              onSuccess: (res) => {
                                setBulkAssignResult({
                                  assignedCount: res.data.assignedCount,
                                  skippedCount: res.data.skippedCount,
                                });
                                refetchAssignments();
                                refetchShortlisted();
                              },
                              onError: (err: any) => {
                                setAssignError(err?.message || 'Bulk passkey generation failed.');
                              },
                            }
                          );
                        }}
                        className="shrink-0 cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5 mr-1.5" />
                        {isBulkAssigning
                          ? 'Generating...'
                          : `Auto-Generate All (${unassignedList.length})`}
                      </Button>
                    </div>
                  </div>
                );
              })()}
              {assignError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded text-xs text-rose-700">
                  {assignError}
                </div>
              )}

              {shortlistedCandidates.length > 0 && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Pick Shortlisted Candidate ({currentDrive?.name})
                  </label>
                  <Select
                    value={selectedCandidateId}
                    onChange={(e) => {
                      const selId = e.target.value;
                      if (selId.startsWith('BLOCKED_')) {
                        setSelectedCandidateId('');
                        setCandidateName('');
                        setCandidateEmail('');
                        setAssignError('Exam repeat blocked: Candidate has already been assigned or completed this assessment.');
                        return;
                      }
                      setAssignError('');
                      setSelectedCandidateId(selId);
                      const found = shortlistedCandidates.find((c: any) => c.candidateId === selId);
                      if (found) {
                        setCandidateName(found.fullName);
                        setCandidateEmail(found.email);
                      }
                    }}
                    options={[
                      { label: '-- Select Qualified Candidate --', value: '' },
                      ...shortlistedCandidates.map((c: any) => {
                        const isAlreadyAssigned = c.assignedAssessments?.some(
                          (asm: any) => asm.assessmentId === assigningAssessment?.id
                        );
                        return {
                          label: isAlreadyAssigned
                            ? `${c.fullName} (${c.email}) [ALREADY ASSIGNED - REPEAT BLOCKED]`
                            : `${c.fullName} (${c.email})`,
                          value: isAlreadyAssigned ? `BLOCKED_${c.candidateId}` : c.candidateId,
                        };
                      }),
                    ]}
                  />
                </div>
              )}

              <Input
                label="Candidate Full Name"
                required
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
              />
              <Input
                label="Candidate Email Address"
                type="email"
                required
                value={candidateEmail}
                onChange={(e) => setCandidateEmail(e.target.value)}
              />

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" onClick={() => setAssigningAssessment(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" isLoading={isAssigning}>
                  Generate Exam Passcode
                </Button>
              </div>
            </form>
          )}
        </Dialog>
      )}

      {/* Per-Exam Live CCTV Proctoring Modal */}
      {proctoringAssessment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-6xl max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-50 border border-slate-200 shadow-2xl">
            <div className="sticky top-0 z-10 px-5 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[#111111] dark:text-stone-100">
                  Live Exam Proctoring — {proctoringAssessment.title}
                </h3>
                <p className="text-xs text-[#6b6b66] dark:text-zinc-400">
                  Drive: {currentDrive?.name || 'Selected Drive'} · Scoped to candidates assigned to this assessment
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProctoringAssessment(null)}
                className="p-1.5 rounded-lg text-[#6b6b66] dark:text-zinc-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5">
              <LiveCctvSurveillanceGrid
                sessions={(() => {
                  const examAssignIds = new Set(
                    assignments
                      .filter((asgn) => asgn.assessmentId === proctoringAssessment.id)
                      .map((asgn) => asgn.id)
                  );
                  return invigilations.filter((sess) => examAssignIds.has(sess.assignmentId));
                })()}
                title={`CCTV Wall — ${proctoringAssessment.title}`}
                subtitle="Paginated live candidate camera streams for this assessment."
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
