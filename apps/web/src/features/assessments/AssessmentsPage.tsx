import { useState, useMemo } from 'react';
import {
  useAssessments,
  useCreateAssessment,
  useUploadQuestionPaper,
  usePublishAssessment,
  useCloseAssessment,
  useAssessmentAssignments,
  useInvigilations,
  useAssignAssessment,
  useBulkAssignAssessment,
  useApplications,
  useScreenApplication,
  useDriveShortlistedCandidates,
} from './hooks/useAssessments';
import { useRecruitmentDrives } from '../recruitment/hooks/useRecruitment';
import { Table, TableHead, TableRow, TableHeader, TableBody, TableCell } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Dialog } from '@/components/ui/Dialog';
import { Textarea } from '@/components/ui/Textarea';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  QuestionTypes,
  AssessmentStatuses,
  type QuestionType,
  type AssessmentItem,
  type CandidateApplicationItem,
} from '@/types';
import {
  Award,
  Plus,
  Upload,
  Clock,
  Trash2,
  Users,
  Video,
  UserPlus,
  CheckCircle,
  FileText,
  Search,
  ExternalLink,
  CheckSquare,
  Square,
  XCircle,
  FileSpreadsheet,
  Download,
} from 'lucide-react';
import { assessmentService } from '@/services/api/assessmentService';

import { LiveCctvSurveillanceGrid } from './components/LiveCctvSurveillanceGrid';

interface QuestionDraft {
  id: string;
  sectionTitle?: string;
  questionText: string;
  questionType: QuestionType;
  options: { id: string; text: string }[];
  weightage: number;
  negativeMarks: number;
  timeLimitSeconds?: number;
  correctOptionIds: string[];
}

export function AssessmentsPage() {
  const [activeTab, setActiveTab] = useState<'all' | 'create_manual' | 'create_upload' | 'assignments_monitoring' | 'applications_intake'>('all');
  const [previewModalAssessment, setPreviewModalAssessment] = useState<AssessmentItem | null>(null);
  const [assignModalAssessment, setAssignModalAssessment] = useState<AssessmentItem | null>(null);
  const [selectedMonitoringAssessmentId, setSelectedMonitoringAssessmentId] = useState<string>('ALL');

  // Application Intake state
  const [selectedAppIds, setSelectedAppIds] = useState<string[]>([]);
  const [appSearch, setAppSearch] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState<string>('ALL');
  const [inspectingApp, setInspectingApp] = useState<CandidateApplicationItem | null>(null);

  // Assignment Modal Form
  const [selectedShortlistedCandidateId, setSelectedShortlistedCandidateId] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [candidateName, setCandidateName] = useState('');
  const [assignError, setAssignError] = useState('');
  const [assignSuccessPasscode, setAssignSuccessPasscode] = useState<string | null>(null);
  const [bulkAssignResult, setBulkAssignResult] = useState<{
    assignedCount: number;
    skippedCount: number;
  } | null>(null);
  const [exportingFormat, setExportingFormat] = useState<'csv' | 'xlsx' | null>(null);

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

  const { data, isLoading, refetch } = useAssessments();
  const assessments: AssessmentItem[] = (data?.data as AssessmentItem[]) || [];

  const { data: assignmentsData, refetch: refetchAssignments } = useAssessmentAssignments();
  const assignments = assignmentsData?.data || [];

  const { data: invigilationsData } = useInvigilations();
  const invigilations = invigilationsData?.data || [];

  const { data: applicationsData, refetch: refetchApplications } = useApplications();
  const applications: CandidateApplicationItem[] = (applicationsData?.data as CandidateApplicationItem[]) || [];

  const shortlistedCandidates = useMemo(() => {
    return applications.filter((app) => app.status === 'SHORTLISTED');
  }, [applications]);

  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      const matchesSearch =
        !appSearch.trim() ||
        app.fullName.toLowerCase().includes(appSearch.toLowerCase()) ||
        app.email.toLowerCase().includes(appSearch.toLowerCase()) ||
        app.skills.some((s) => s.toLowerCase().includes(appSearch.toLowerCase()));
      const matchesStatus = appStatusFilter === 'ALL' || app.status === appStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [applications, appSearch, appStatusFilter]);

  const handleSelectAllApps = () => {
    if (selectedAppIds.length === filteredApplications.length) {
      setSelectedAppIds([]);
    } else {
      setSelectedAppIds(filteredApplications.map((a) => a.id));
    }
  };

  const handleToggleAppSelection = (id: string) => {
    setSelectedAppIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleBatchScreen = (status: 'SHORTLISTED' | 'REJECTED') => {
    if (selectedAppIds.length === 0) return;
    Promise.all(
      selectedAppIds.map((id) =>
        screenApp({
          id,
          data: {
            status,
            screeningNotes: `Batch updated to ${status} by Admin`,
          },
        })
      )
    ).then(() => {
      setSelectedAppIds([]);
      refetchApplications();
    });
  };

  const { mutate: createAssessment, isPending: isCreating } = useCreateAssessment();
  const { mutate: uploadPaper, isPending: isUploading } = useUploadQuestionPaper();
  const { mutate: publishAssessment, isPending: isPublishing } = usePublishAssessment();
  const { mutate: closeAssessment, isPending: isClosing } = useCloseAssessment();
  const { mutate: assignCandidate, isPending: isAssigning } = useAssignAssessment();
  const { mutate: screenApp, isPending: isScreening } = useScreenApplication();

  // Manual Designer Form State
  const [selectedDriveId, setSelectedDriveId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('Attempt all questions. Correct answers receive configured marks.');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [passingPercentage, setPassingPercentage] = useState(50);
  const [formError, setFormError] = useState('');

  // Fetch all drives for dropdown
  const { data: drivesData } = useRecruitmentDrives();
  const drives = Array.isArray(drivesData) ? drivesData : (drivesData as any)?.data || [];

  // Fetch shortlisted candidates for selected drive
  const { data: shortlistedData } = useDriveShortlistedCandidates(selectedDriveId);
  const eligibleCandidates = shortlistedData?.candidates || [];

  const [questions, setQuestions] = useState<QuestionDraft[]>([]);

  // Upload Question Paper Form State
  const [uploadDriveId, setUploadDriveId] = useState<string>('');
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadFormat, setUploadFormat] = useState<'structured_text' | 'json' | 'csv'>('json');
  const [uploadContent, setUploadContent] = useState('');
  const [uploadError, setUploadError] = useState('');

  // Derived Total Marks
  const calculatedTotalMarks = useMemo(() => {
    return questions.reduce((sum, q) => sum + (Number(q.weightage) || 0), 0);
  }, [questions]);

  // Question handlers
  const handleAddQuestion = () => {
    const nextNum = questions.length + 1;
    setQuestions([
      ...questions,
      {
        id: `q_${Date.now()}`,
        questionText: `Question ${nextNum}: `,
        questionType: QuestionTypes.SINGLE_CHOICE,
        options: [
          { id: 'A', text: 'Option A' },
          { id: 'B', text: 'Option B' },
        ],
        weightage: 5,
        negativeMarks: 0,
        correctOptionIds: ['A'],
      },
    ]);
  };

  const handleRemoveQuestion = (index: number) => {
    if (questions.length <= 1) {
      alert('Assessment must contain at least 1 question.');
      return;
    }
    setQuestions(questions.filter((_, idx) => idx !== index));
  };

  const handleUpdateQuestion = (index: number, patch: Partial<QuestionDraft>) => {
    const updated = [...questions];
    updated[index] = { ...updated[index], ...patch };
    setQuestions(updated);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Assessment title is required.');
      return;
    }

    // Validate all questions
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.questionText.trim()) {
        setFormError(`Question #${i + 1} text cannot be empty.`);
        return;
      }
      if (q.weightage <= 0) {
        setFormError(`Question #${i + 1} weightage must be greater than 0.`);
        return;
      }
      if (q.correctOptionIds.length === 0) {
        setFormError(`Question #${i + 1} must have at least one correct option configured.`);
        return;
      }
    }

    setFormError('');

    createAssessment(
      {
        title: title.trim(),
        description: description.trim() || undefined,
        instructions: instructions.trim() || undefined,
        driveId: selectedDriveId || undefined,
        durationMinutes,
        passingPercentage,
        questions: questions.map((q, idx) => ({
          sectionTitle: q.sectionTitle?.trim() || undefined,
          questionText: q.questionText,
          questionType: q.questionType,
          options: q.options,
          order: idx + 1,
          weightage: Number(q.weightage),
          negativeMarks: Number(q.negativeMarks) || 0,
          timeLimitSeconds: q.timeLimitSeconds,
          correctOptionIds: q.correctOptionIds,
        })),
      },
      {
        onSuccess: () => {
          setActiveTab('all');
          setTitle('');
          setDescription('');
          refetch();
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
      setUploadError('Title and question paper content are required.');
      return;
    }
    setUploadError('');

    uploadPaper(
      {
        title: uploadTitle.trim(),
        rawContent: uploadContent,
        format: uploadFormat,
        driveId: uploadDriveId || undefined,
        durationMinutes: 60,
        passingPercentage: 50,
      },
      {
        onSuccess: () => {
          setActiveTab('all');
          setUploadTitle('');
          refetch();
        },
        onError: (err: any) => {
          setUploadError(err.message || 'Failed to parse and upload question paper.');
        },
      }
    );
  };

  const handlePublish = (id: string) => {
    if (confirm('Publish this assessment? Once published, questions cannot be modified.')) {
      publishAssessment(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Assessment & Exam Management
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Challenge 2: Exam Designing, Custom Question Weightage, Negative Marking & Protected Answer Keys.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={activeTab === 'all' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setActiveTab('all')}
          >
            Assessments List
          </Button>
          <Button
            variant={activeTab === 'create_manual' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setActiveTab('create_manual')}
          >
            <Plus className="w-3.5 h-3.5 mr-1" />
            Manual Designer
          </Button>
          <Button
            variant={activeTab === 'create_upload' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setActiveTab('create_upload')}
          >
            <Upload className="w-3.5 h-3.5 mr-1" />
            Upload Paper
          </Button>
          <Button
            variant={activeTab === 'assignments_monitoring' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setActiveTab('assignments_monitoring')}
          >
            <Users className="w-3.5 h-3.5 mr-1" />
            Assignments & Monitoring
          </Button>
          <Button
            variant={activeTab === 'applications_intake' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setActiveTab('applications_intake')}
          >
            <FileText className="w-3.5 h-3.5 mr-1" />
            Candidate Applications
          </Button>
        </div>
      </div>

      {/* TAB 1: LIST ASSESSMENTS */}
      {activeTab === 'all' && (
        <Card className="border-slate-200/90 shadow-xs overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-4">
              <Skeleton className="h-9 w-full rounded-md" />
              <Skeleton className="h-12 w-full rounded-md" />
            </div>
          ) : assessments.length === 0 ? (
            <div className="p-8">
              <EmptyState
                icon={<Award className="h-10 w-10 text-slate-300" />}
                title="No assessments configured"
                description="Design your first assessment using the Manual Designer or Upload an existing question paper."
                actionLabel="Open Manual Designer"
                onAction={() => setActiveTab('create_manual')}
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Assessment Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Questions</TableHead>
                  <TableHead>Total Marks</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Pass %</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assessments.map((a) => (
                  <TableRow key={a.id} className="hover:bg-slate-50/75 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded bg-[#eef1eb] text-[#234d39]">
                          <Award className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-xs text-slate-900">{a.title}</p>
                          {a.description && (
                            <p className="text-[11px] text-slate-400 line-clamp-1">{a.description}</p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={a.status === AssessmentStatuses.PUBLISHED ? 'success' : 'outline'}>
                        {a.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs font-semibold text-slate-700">{a.questionCount} Qs</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs font-bold text-slate-900">{a.totalMarks} pts</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-slate-600 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {a.durationMinutes} min
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs font-medium text-slate-700">{a.passingPercentage}%</span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {a.status === AssessmentStatuses.DRAFT && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handlePublish(a.id)}
                            disabled={isPublishing}
                          >
                            Publish
                          </Button>
                        )}
                        {a.status === AssessmentStatuses.PUBLISHED && (
                          <>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setSelectedMonitoringAssessmentId(a.id);
                                setActiveTab('assignments_monitoring');
                              }}
                              className="border-emerald-200 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-100"
                            >
                              <Video className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                              Live Proctoring
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setAssignModalAssessment(a);
                                setAssignSuccessPasscode(null);
                                setAssignError('');
                                setCandidateEmail('');
                                setCandidateName('');
                              }}
                            >
                              <UserPlus className="w-3.5 h-3.5 mr-1" />
                              Assign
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
                                  closeAssessment({ id: a.id });
                                }
                              }}
                              disabled={isClosing}
                              className="border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100"
                            >
                              End Exam
                            </Button>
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
                              className="inline-flex items-center px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 gap-1 cursor-pointer"
                              title="Download Native Excel (.xlsx) Results"
                            >
                              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                              <span>XLSX</span>
                            </button>
                          </>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setPreviewModalAssessment(a)}
                        >
                          Preview
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      )}

      {/* TAB 2: MANUAL ASSESSMENT DESIGNER */}
      {activeTab === 'create_manual' && (
        <form onSubmit={handleManualSubmit} className="space-y-6">
          {formError && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          {/* Assessment Meta Card */}
          <Card className="border-slate-200/90 shadow-xs">
            <CardHeader>
              <CardTitle>Assessment Configuration & Drive Targeting</CardTitle>
              <CardDescription>
                Select target recruitment drive to load eligible screened candidates, and configure overall timings and rules.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Recruitment Drive (Optional / Drive-Specific Pool)
                  </label>
                  <Select
                    value={selectedDriveId}
                    onChange={(e) => setSelectedDriveId(e.target.value)}
                    options={[
                      { label: '— Open / General Assessment (Any Candidate) —', value: '' },
                      ...drives.map((d: any) => ({
                        label: `${d.name} (${d.status})`,
                        value: d.id,
                      })),
                    ]}
                  />
                </div>

                <Input
                  label="Assessment Title"
                  placeholder="e.g. Core Engineering Assessment 2026"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              {selectedDriveId && (
                <div className="p-3.5 rounded-xl border border-[#dbe3dc] bg-[#eef1eb] flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Users className="w-4 h-4 text-[#234d39]" />
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">
                        Eligible Shortlisted Candidates Pool: {eligibleCandidates.length}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        Candidates verified through Resume Screening & ATS evaluation in this drive
                      </span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#dbe3dc] text-[#234d39] border border-[#b7c9bd]">
                    Screening Qualified
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input
                  label="Total Duration (Minutes)"
                  type="number"
                  min={1}
                  required
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(parseInt(e.target.value, 10) || 60)}
                />
                <Input
                  label="Passing Threshold (%)"
                  type="number"
                  min={0}
                  max={100}
                  required
                  value={passingPercentage}
                  onChange={(e) => setPassingPercentage(parseFloat(e.target.value) || 50)}
                />
                <div className="p-3 rounded-lg border border-[#dbe3dc] bg-[#eef1eb] flex flex-col justify-center">
                  <span className="text-[10px] font-bold text-[#234d39] uppercase tracking-wider">Derived Total Marks</span>
                  <span className="text-xl font-bold text-[#234d39]">{calculatedTotalMarks} pts</span>
                </div>
              </div>

              <Textarea
                label="Examination Instructions"
                rows={2}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
              />
            </CardContent>
          </Card>

          {/* Question List Builder */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Questions ({questions.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Admin independently configures positive weightage and negative marking for each question.
                </p>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={handleAddQuestion}>
                <Plus className="w-3.5 h-3.5 mr-1" />
                Add Question
              </Button>
            </div>

            {questions.map((q, idx) => (
              <Card key={q.id} className="border-slate-200/90 shadow-xs p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <span className="font-bold text-xs text-slate-500 uppercase tracking-wider">
                    Question #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveQuestion(idx)}
                    className="text-slate-400 hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Section Title (e.g. Quantitative, Technical, Coding)"
                    placeholder="General / Core Technical"
                    value={q.sectionTitle || ''}
                    onChange={(e) => handleUpdateQuestion(idx, { sectionTitle: e.target.value })}
                  />
                  <Input
                    label="Per-Question Time Limit (Seconds, Optional)"
                    type="number"
                    min={0}
                    placeholder="e.g. 60 (0 for no per-question limit)"
                    value={q.timeLimitSeconds || ''}
                    onChange={(e) => handleUpdateQuestion(idx, { timeLimitSeconds: parseInt(e.target.value, 10) || undefined })}
                  />
                </div>

                <Input
                  label="Question Prompt"
                  placeholder="Enter question text..."
                  value={q.questionText}
                  onChange={(e) => handleUpdateQuestion(idx, { questionText: e.target.value })}
                />

                {/* Question Marking & Type Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200/70">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Positive Marks (Weightage)
                    </label>
                    <Input
                      type="number"
                      step="0.25"
                      min="0.25"
                      value={q.weightage}
                      onChange={(e) => handleUpdateQuestion(idx, { weightage: parseFloat(e.target.value) || 1 })}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Negative Penalty Marks
                    </label>
                    <Input
                      type="number"
                      step="0.25"
                      min="0"
                      value={q.negativeMarks}
                      onChange={(e) => handleUpdateQuestion(idx, { negativeMarks: parseFloat(e.target.value) || 0 })}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Question Type
                    </label>
                    <Select
                      value={q.questionType}
                      onChange={(e) => {
                        const newType = e.target.value as QuestionType;
                        handleUpdateQuestion(idx, {
                          questionType: newType,
                          correctOptionIds: newType === QuestionTypes.SINGLE_CHOICE ? [q.options[0].id] : q.correctOptionIds,
                        });
                      }}
                      options={[
                        { label: 'Single Choice (MCQ)', value: QuestionTypes.SINGLE_CHOICE },
                        { label: 'Multiple Choice (MCQ)', value: QuestionTypes.MULTIPLE_CHOICE },
                      ]}
                    />
                  </div>
                </div>

                {/* Options & Correct Answer Configuration */}
                <div className="space-y-2 pt-2">
                  <p className="text-[11px] font-semibold text-slate-600">
                    Options & Correct Answer Selection:
                  </p>
                  <div className="space-y-2">
                    {q.options.map((opt, oIdx) => {
                      const isCorrect = q.correctOptionIds.includes(opt.id);
                      return (
                        <div key={opt.id} className="flex items-center gap-3">
                          <input
                            type={q.questionType === QuestionTypes.SINGLE_CHOICE ? 'radio' : 'checkbox'}
                            name={`correct_${q.id}`}
                            checked={isCorrect}
                            onChange={() => {
                              if (q.questionType === QuestionTypes.SINGLE_CHOICE) {
                                handleUpdateQuestion(idx, { correctOptionIds: [opt.id] });
                              } else {
                                const newSet = isCorrect
                                  ? q.correctOptionIds.filter((id) => id !== opt.id)
                                  : [...q.correctOptionIds, opt.id];
                                handleUpdateQuestion(idx, { correctOptionIds: newSet.length > 0 ? newSet : [opt.id] });
                              }
                            }}
                            className="h-4 w-4 text-brand-600 focus:ring-brand-500 rounded"
                          />
                          <span className="font-mono text-xs font-bold text-slate-500">{opt.id})</span>
                          <Input
                            className="flex-1"
                            value={opt.text}
                            onChange={(e) => {
                              const newOpts = [...q.options];
                              newOpts[oIdx] = { ...newOpts[oIdx], text: e.target.value };
                              handleUpdateQuestion(idx, { options: newOpts });
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <Button type="button" variant="ghost" onClick={() => setActiveTab('all')}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isCreating}>
              Create & Save Assessment Draft
            </Button>
          </div>
        </form>
      )}

      {/* TAB 3: UPLOAD EXISTING QUESTION PAPER */}
      {activeTab === 'create_upload' && (
        <form onSubmit={handleUploadSubmit} className="space-y-6">
          {uploadError && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {uploadError}
            </div>
          )}

          <Card className="border-slate-200/90 shadow-xs">
            <CardHeader>
              <CardTitle>Method A: Upload Existing Question Paper</CardTitle>
              <CardDescription>
                Upload question papers via standard JSON, CSV, or structured text formats. Sections, individual time limits, positive weightage and negative markings are automatically structured for review.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Recruitment Drive (Optional)
                  </label>
                  <Select
                    value={uploadDriveId}
                    onChange={(e) => setUploadDriveId(e.target.value)}
                    options={[
                      { label: '— Open / General Assessment —', value: '' },
                      ...drives.map((d: any) => ({
                        label: `${d.name} (${d.status})`,
                        value: d.id,
                      })),
                    ]}
                  />
                </div>

                <Input
                  label="Assessment Title"
                  placeholder="e.g. Uploaded Mathematics & Logic Paper"
                  required
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="File/Content Format"
                  value={uploadFormat}
                  onChange={(e) => setUploadFormat(e.target.value as 'structured_text' | 'json' | 'csv')}
                  options={[
                    { label: 'JSON Schema (Sections, Questions & Answers)', value: 'json' },
                    { label: 'CSV Format (Prompt, OptionA, OptionB, OptionC, OptionD, Answer, Marks, Neg)', value: 'csv' },
                    { label: 'Structured Text (Q: ... A) ... B) ... Answer: A)', value: 'structured_text' },
                  ]}
                />

                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="file"
                    accept=".json,.csv,.txt"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const content = reader.result as string;
                        setUploadContent(content);
                        if (file.name.endsWith('.json')) setUploadFormat('json');
                        else if (file.name.endsWith('.csv')) setUploadFormat('csv');
                        else setUploadFormat('structured_text');
                      };
                      reader.readAsText(file);
                    }}
                    className="text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#dbe3dc] file:text-[#234d39] hover:file:bg-[#b7c9bd]/50 cursor-pointer"
                  />
                </div>
              </div>

              <Textarea
                label="Question Paper Raw Text / Content"
                rows={12}
                className="font-mono text-xs"
                value={uploadContent}
                onChange={(e) => setUploadContent(e.target.value)}
              />
            </CardContent>
          </Card>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="ghost" onClick={() => setActiveTab('all')}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isUploading}>
              <Upload className="w-3.5 h-3.5 mr-1.5" />
              Parse & Save as Editable Draft
            </Button>
          </div>
        </form>
      )}

      {/* TAB 4: ASSIGNMENTS & LIVE PROCTORING MONITORING */}
      {activeTab === 'assignments_monitoring' && (
        <div className="space-y-6">
          {/* Per-Exam Surveillance Filter */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200/90 rounded-xl px-4 py-3 shadow-xs">
            <div className="text-xs text-slate-600">
              <strong className="text-slate-900">Per-Exam Surveillance Scope:</strong> Select a live assessment to isolate its candidate CCTV feeds.
            </div>
            <select
              value={selectedMonitoringAssessmentId}
              onChange={(e) => setSelectedMonitoringAssessmentId(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#dbe3dc]"
            >
              <option value="ALL">All Live Assessments ({invigilations.length} feeds)</option>
              {assessments
                .filter((a) => a.status === AssessmentStatuses.PUBLISHED)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
            </select>
          </div>

          {/* Active Proctoring Sessions (Paginated CCTV Grid) */}
          <LiveCctvSurveillanceGrid
            sessions={
              selectedMonitoringAssessmentId === 'ALL'
                ? invigilations
                : invigilations.filter((sess) => {
                    const examAssignIds = new Set(
                      assignments
                        .filter((asgn) => asgn.assessmentId === selectedMonitoringAssessmentId)
                        .map((asgn) => asgn.id)
                    );
                    return examAssignIds.has(sess.assignmentId);
                  })
            }
            title={
              selectedMonitoringAssessmentId === 'ALL'
                ? 'Live WebRTC Remote Camera Surveillance Feeds'
                : `Live Proctoring — ${
                    assessments.find((a) => a.id === selectedMonitoringAssessmentId)?.title || 'Selected Exam'
                  }`
            }
            subtitle="Real-time peer-to-peer browser video stream from active candidates, heartbeats, and live violation auditing."
          />

          {/* Assigned Candidates Table */}
          <Card className="border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#234d39]" />
                  Assigned Candidate Exam Passcodes
                </CardTitle>
                <CardDescription>
                  Candidates access their exam at <code className="bg-slate-100 px-1 py-0.5 rounded text-[11px]">/exam-portal</code> using their registered email and generated passcode.
                </CardDescription>
              </div>
              {assignments.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={exportingFormat !== null}
                    onClick={() => handleExportPasskeys(selectedMonitoringAssessmentId === 'ALL' ? 'all' : selectedMonitoringAssessmentId, 'xlsx')}
                    className="cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-[#234d39]" />
                    {exportingFormat === 'xlsx' ? 'Exporting...' : 'Download Excel (.xlsx)'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={exportingFormat !== null}
                    onClick={() => handleExportPasskeys(selectedMonitoringAssessmentId === 'ALL' ? 'all' : selectedMonitoringAssessmentId, 'csv')}
                    className="cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 mr-1.5" />
                    {exportingFormat === 'csv' ? 'Exporting...' : 'Download CSV'}
                  </Button>
                </div>
              )}
            </CardHeader>
            <CardContent>
              {assignments.length === 0 ? (
                <p className="text-xs text-slate-500 py-3 italic">
                  No candidates have been assigned to assessments yet. Click "Assign" on any published assessment.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Candidate</TableHead>
                      <TableHead>Assessment ID</TableHead>
                      <TableHead>Secure Passcode</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Assigned At</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {assignments.map((asgn) => (
                      <TableRow key={asgn.id}>
                        <TableCell>
                          <div>
                            <div className="font-semibold text-slate-900">{asgn.candidateName}</div>
                            <div className="text-xs text-slate-500">{asgn.candidateEmail}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-xs text-slate-600">{asgn.assessmentId.slice(0, 8)}...</span>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-xs font-bold bg-[#eef1eb] text-[#234d39] border border-[#dbe3dc] px-2 py-0.5 rounded">
                            {asgn.accessPasscode}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              asgn.status === 'SUBMITTED'
                                ? 'success'
                                : asgn.status === 'IN_PROGRESS'
                                ? 'warning'
                                : 'outline'
                            }
                          >
                            {asgn.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="text-xs text-slate-500">
                            {new Date(asgn.assignedAt).toLocaleDateString()}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Candidate Assignment Dialog */}
      {assignModalAssessment && (
        <Dialog
          isOpen={Boolean(assignModalAssessment)}
          onClose={() => {
            setAssignModalAssessment(null);
            setBulkAssignResult(null);
          }}
          title={`Assign Candidate: ${assignModalAssessment.title}`}
          description="Grant exam access to candidates. Auto-generate passkeys for all shortlisted candidates at once or assign individually."
        >
          {bulkAssignResult ? (
            <div className="space-y-4 py-2">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto" />
                <h4 className="text-sm font-bold text-emerald-900">Bulk Passkeys Generated!</h4>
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
                    onClick={() => handleExportPasskeys(assignModalAssessment.id, 'xlsx')}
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
                    onClick={() => handleExportPasskeys(assignModalAssessment.id, 'csv')}
                    className="cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 mr-1.5" />
                    {exportingFormat === 'csv' ? 'Downloading...' : 'Download CSV (.csv)'}
                  </Button>
                </div>
              </div>
              <div className="flex justify-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setAssignModalAssessment(null);
                    setBulkAssignResult(null);
                  }}
                >
                  Done
                </Button>
              </div>
            </div>
          ) : assignSuccessPasscode ? (
            <div className="space-y-4 py-2">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                <CheckCircle className="w-8 h-8 text-emerald-600 mx-auto" />
                <h4 className="text-sm font-bold text-emerald-900">Candidate Assigned Successfully!</h4>
                <p className="text-xs text-emerald-700">
                  Provide these credentials to the candidate to take the exam:
                </p>
                <div className="bg-white p-3 rounded-lg border border-emerald-300 font-mono text-sm font-bold text-[#234d39] inline-block px-6">
                  {assignSuccessPasscode}
                </div>
                <p className="text-[11px] text-slate-500">
                  Exam Portal URL: <strong className="text-slate-800">/exam-portal</strong>
                </p>
              </div>
              <div className="flex justify-end">
                <Button variant="primary" onClick={() => setAssignModalAssessment(null)}>
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setAssignError('');
                assignCandidate(
                  {
                    assessmentId: assignModalAssessment.id,
                    candidateEmail: candidateEmail.trim(),
                    candidateName: candidateName.trim(),
                  },
                  {
                    onSuccess: (res) => {
                      setAssignSuccessPasscode(res.data.accessPasscode);
                      refetchAssignments();
                    },
                    onError: (err: any) => {
                      setAssignError(err.message || 'Failed to assign candidate.');
                    },
                  }
                );
              }}
              className="space-y-4 py-2"
            >
              {shortlistedCandidates.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[#eef1eb] border border-[#dbe3dc] flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#141c18]">Bulk Auto-Generate Passkeys</p>
                    <p className="text-[11px] text-[#526058]">
                      Generate passkeys for all {shortlistedCandidates.length} shortlisted candidates at once &amp; download Excel/CSV.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={isBulkAssigning}
                    onClick={() => {
                      setAssignError('');
                      bulkAssignAssessment(
                        {
                          assessmentId: assignModalAssessment.id,
                          candidates: shortlistedCandidates.map((c) => ({
                            candidateEmail: c.email,
                            candidateName: c.fullName,
                          })),
                        },
                        {
                          onSuccess: (res) => {
                            setBulkAssignResult({
                              assignedCount: res.data.assignedCount,
                              skippedCount: res.data.skippedCount,
                            });
                            refetchAssignments();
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
                    {isBulkAssigning ? 'Generating...' : `Auto-Generate All (${shortlistedCandidates.length})`}
                  </Button>
                </div>
              )}

              {assignError && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 rounded text-xs text-rose-700">
                  {assignError}
                </div>
              )}

              {shortlistedCandidates.length > 0 && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Select Shortlisted Candidate (from Screening)
                  </label>
                  <Select
                    value={selectedShortlistedCandidateId}
                    onChange={(e) => {
                      const selId = e.target.value;
                      setSelectedShortlistedCandidateId(selId);
                      const found = shortlistedCandidates.find((c) => c.id === selId);
                      if (found) {
                        setCandidateName(found.fullName);
                        setCandidateEmail(found.email);
                      }
                    }}
                    options={[
                      { label: '-- Select a Shortlisted Candidate --', value: '' },
                      ...shortlistedCandidates.map((c) => ({
                        label: `${c.fullName} (${c.email}) - ${c.education || 'Shortlisted'}`,
                        value: c.id,
                      })),
                    ]}
                  />
                  <p className="text-[11px] text-slate-500">
                    Or enter candidate details manually below.
                  </p>
                </div>
              )}

              <Input
                label="Candidate Full Name"
                required
                placeholder="e.g. John Doe"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
              />
              <Input
                label="Candidate Email Address"
                type="email"
                required
                placeholder="candidate@example.com"
                value={candidateEmail}
                onChange={(e) => setCandidateEmail(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" onClick={() => setAssignModalAssessment(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" isLoading={isAssigning}>
                  Generate Passcode & Assign
                </Button>
              </div>
            </form>
          )}
        </Dialog>
      )}

      {/* TAB 5: CANDIDATE APPLICATION INTAKE & SCREENING */}
      {activeTab === 'applications_intake' && (
        <div className="space-y-6">
          <Card className="border-slate-200/90 shadow-xs">
            <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-3">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#234d39]" />
                  Candidate Applications Intake & Screening
                </CardTitle>
                <CardDescription>
                  Review submitted external candidate profiles, inspect resume references, and shortlist for examination rounds.
                </CardDescription>
              </div>

              {selectedAppIds.length > 0 && (
                <div className="flex items-center gap-2 bg-[#eef1eb] border border-[#dbe3dc] px-3 py-1.5 rounded-lg text-xs">
                  <span className="font-semibold text-[#234d39]">{selectedAppIds.length} Selected</span>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={isScreening}
                    onClick={() => handleBatchScreen('SHORTLISTED')}
                  >
                    <CheckCircle className="w-3.5 h-3.5 mr-1" />
                    Approve / Shortlist
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={isScreening}
                    onClick={() => handleBatchScreen('REJECTED')}
                  >
                    <XCircle className="w-3.5 h-3.5 mr-1" />
                    Reject
                  </Button>
                </div>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Search & Filters */}
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <div className="relative flex-1 w-full">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <Input
                    placeholder="Search by candidate name, email, or skill keywords..."
                    className="pl-9"
                    value={appSearch}
                    onChange={(e) => setAppSearch(e.target.value)}
                  />
                </div>
                <div className="w-full sm:w-48">
                  <Select
                    value={appStatusFilter}
                    onChange={(e) => setAppStatusFilter(e.target.value)}
                    options={[
                      { label: 'All Statuses', value: 'ALL' },
                      { label: 'SUBMITTED', value: 'SUBMITTED' },
                      { label: 'SHORTLISTED', value: 'SHORTLISTED' },
                      { label: 'REJECTED', value: 'REJECTED' },
                      { label: 'SCREENED', value: 'SCREENED' },
                    ]}
                  />
                </div>
              </div>

              {filteredApplications.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center italic">
                  No candidate applications matched the filter criteria.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10">
                          <button
                            type="button"
                            onClick={handleSelectAllApps}
                            className="text-slate-500 hover:text-slate-800"
                          >
                            {selectedAppIds.length === filteredApplications.length ? (
                              <CheckSquare className="w-4 h-4 text-[#234d39]" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        </TableHead>
                        <TableHead>Candidate</TableHead>
                        <TableHead>Education & Experience</TableHead>
                        <TableHead>Skills</TableHead>
                        <TableHead>Resume</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredApplications.map((app) => {
                        const isSelected = selectedAppIds.includes(app.id);
                        return (
                          <TableRow key={app.id}>
                            <TableCell>
                              <button
                                type="button"
                                onClick={() => handleToggleAppSelection(app.id)}
                                className="text-slate-500 hover:text-slate-800"
                              >
                                {isSelected ? (
                                  <CheckSquare className="w-4 h-4 text-[#234d39]" />
                                ) : (
                                  <Square className="w-4 h-4" />
                                )}
                              </button>
                            </TableCell>
                            <TableCell>
                              <div>
                                <div className="font-semibold text-slate-900">{app.fullName}</div>
                                <div className="text-xs text-slate-500">{app.email}</div>
                                <div className="text-[11px] text-slate-400">{app.phone}</div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="text-xs text-slate-800">{app.education}</div>
                              <div className="text-[11px] text-slate-500">{app.experienceYears} years experience</div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1 max-w-xs">
                                {app.skills.map((s, idx) => (
                                  <span
                                    key={idx}
                                    className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 text-slate-700 rounded text-[10px]"
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>
                            </TableCell>
                            <TableCell>
                              <a
                                href={app.resumeUrlOrRef}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-[#234d39] hover:underline"
                              >
                                <span>View Document</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  app.status === 'SHORTLISTED'
                                    ? 'success'
                                    : app.status === 'REJECTED'
                                    ? 'danger'
                                    : 'outline'
                                }
                              >
                                {app.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setInspectingApp(app)}
                                >
                                  Details
                                </Button>
                                {app.status !== 'SHORTLISTED' && (
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => {
                                      screenApp(
                                        {
                                          id: app.id,
                                          data: { status: 'SHORTLISTED', screeningNotes: 'Shortlisted by Admin' },
                                        },
                                        { onSuccess: () => refetchApplications() }
                                      );
                                    }}
                                  >
                                    Approve
                                  </Button>
                                )}
                                {app.status !== 'REJECTED' && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => {
                                      screenApp(
                                        {
                                          id: app.id,
                                          data: { status: 'REJECTED', screeningNotes: 'Rejected by Admin' },
                                        },
                                        { onSuccess: () => refetchApplications() }
                                      );
                                    }}
                                  >
                                    Reject
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Candidate Application Detail Inspection Dialog */}
      {inspectingApp && (
        <Dialog
          isOpen={Boolean(inspectingApp)}
          onClose={() => setInspectingApp(null)}
          title={`Candidate Details: ${inspectingApp.fullName}`}
          description={`Application ID: ${inspectingApp.id} • Submitted: ${new Date(inspectingApp.createdAt).toLocaleDateString()}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <div>
                <span className="text-slate-500 block">Email Address:</span>
                <span className="font-medium text-slate-800">{inspectingApp.email}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Phone Number:</span>
                <span className="font-medium text-slate-800">{inspectingApp.phone}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Education:</span>
                <span className="font-medium text-slate-800">{inspectingApp.education}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Years Experience:</span>
                <span className="font-medium text-slate-800">{inspectingApp.experienceYears} Years</span>
              </div>
            </div>

            <div>
              <span className="text-slate-500 block mb-1">Declared Competencies & Skills:</span>
              <div className="flex flex-wrap gap-1.5">
                {inspectingApp.skills.map((s, idx) => (
                  <span
                    key={idx}
                    className="px-2 py-0.5 bg-[#eef1eb] border border-[#dbe3dc] text-[#234d39] rounded text-xs"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <span className="text-slate-500 block mb-1">Attached Resume Reference:</span>
              <a
                href={inspectingApp.resumeUrlOrRef}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 p-2 rounded border border-slate-200 bg-white text-[#234d39] hover:bg-slate-50 font-medium"
              >
                <FileText className="w-4 h-4" />
                <span>Open Authorized Resume Reference</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {inspectingApp.screeningNotes && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900">
                <span className="font-semibold block mb-0.5">Screening Notes:</span>
                <p>{inspectingApp.screeningNotes}</p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <Button variant="ghost" onClick={() => setInspectingApp(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  screenApp(
                    {
                      id: inspectingApp.id,
                      data: { status: 'SHORTLISTED', screeningNotes: 'Approved from detail inspection' },
                    },
                    {
                      onSuccess: () => {
                        setInspectingApp(null);
                        refetchApplications();
                      },
                    }
                  );
                }}
              >
                Approve & Shortlist
              </Button>
            </div>
          </div>
        </Dialog>
      )}



      {/* Preview Modal */}
      {previewModalAssessment && (
        <Dialog
          isOpen={Boolean(previewModalAssessment)}
          onClose={() => setPreviewModalAssessment(null)}
          title={`Preview: ${previewModalAssessment.title}`}
          description={`Status: ${previewModalAssessment.status} • Total Marks: ${previewModalAssessment.totalMarks} • Duration: ${previewModalAssessment.durationMinutes}m`}
        >
          <div className="space-y-4 text-xs text-slate-600">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <p className="font-semibold text-slate-800">Instructions:</p>
              <p>{previewModalAssessment.instructions || 'Standard assessment instructions apply.'}</p>
            </div>
            <p className="text-slate-500 italic">
              Note: Protected answer keys are securely held on the backend and never exposed to candidates.
            </p>
            <div className="flex justify-end pt-3">
              <Button variant="secondary" onClick={() => setPreviewModalAssessment(null)}>
                Close Preview
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
export default AssessmentsPage;
