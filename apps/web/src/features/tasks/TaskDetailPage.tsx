import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  useTask,
  useUpdateTask,
  useUpdateTaskStatus,
  useAssignTaskUser,
  useAddTaskComment,
  useMyLeadScope,
} from './hooks/useTasks';
import { useUsers } from '@/features/users/hooks/useUsers';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { useAuthStore } from '@/features/auth/authStore';
import { taskService } from '@/services/api/taskService';
import {
  Roles,
  TaskStatuses,
  type TaskStatus,
  type TaskPriority,
  type TaskDetailResponse,
} from '@/types';
import {
  CheckSquare,
  ArrowLeft,
  CheckCircle,
  MessageSquare,
  AlertTriangle,
  Edit,
  UserCheck,
  Send,
} from 'lucide-react';
import {
  TaskStatusBadge,
  TaskPriorityBadge,
  TaskAssignee,
  TaskDeadline,
  TaskSubmissionPanel,
  TaskReviewPanel,
  EditTaskModal,
  AssignTaskModal,
} from './components';

export function TaskDetailPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'overview' | 'submissions' | 'subtasks' | 'comments'>('overview');

  const { data, isLoading, isError, error, refetch } = useTask(taskId || '');
  const { mutate: updateStatus, isPending: isUpdatingStatus } = useUpdateTaskStatus();
  const { mutateAsync: updateTaskMutation, isPending: isUpdatingTask } = useUpdateTask();
  const { mutateAsync: assignUserMutation, isPending: isAssigningUser } = useAssignTaskUser();
  const { mutateAsync: addCommentMutation, isPending: isAddingComment } = useAddTaskComment();
  const { data: leadScopeData } = useMyLeadScope();

  // Users query for assignment modal
  const { data: usersData } = useUsers({ limit: 100 });
  const rawUsers = (usersData as any)?.data;
  const allUsers: any[] = Array.isArray(rawUsers)
    ? rawUsers
    : Array.isArray(rawUsers?.data)
      ? rawUsers.data
      : [];
  const developers = allUsers.filter((u) => u.role === Roles.DEVELOPER);

  // Modal states
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);

  // New Comment state
  const [commentInput, setCommentInput] = useState('');

  // Submission & Review Mutation States
  const [isSubmittingWork, setIsSubmittingWork] = useState(false);
  const [isReviewingWork, setIsReviewingWork] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');
  const [actionErrorMsg, setActionErrorMsg] = useState('');

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48 rounded" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !data?.data) {
    return (
      <div className="p-8">
        <ErrorState
          title="Task Not Found"
          message={error?.message || 'Unable to retrieve task details or access is restricted.'}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const detail: TaskDetailResponse = data.data;
  const { task, subtasks = [], submissions = [], comments = [] } = detail;

  const isMentor = user?.role === Roles.MENTOR;
  const isDeveloper = user?.role === Roles.DEVELOPER;
  const ledProjectIds = leadScopeData?.data?.ledProjectIds ?? [];
  const isTeamLeadForTask = Boolean(task.projectId && ledProjectIds.includes(task.projectId));
  const isAssignee =
    task.assigneeId === user?.id ||
    (task as any).developerId === user?.id ||
    (Array.isArray((task as any).task_assignments) &&
      (task as any).task_assignments.some(
        (a: any) =>
          a?.developer_user_id === user?.id ||
          a?.users_task_assignments_developer_user_idTousers?.id === user?.id,
      ));
  const isTaskVerified = (task.status as string) === 'VERIFIED' || task.status === TaskStatuses.COMPLETED;
  const isTaskPending = (task.status as string) === 'PENDING' || task.status === TaskStatuses.TODO;

  const handleStatusChange = (newStatus: TaskStatus) => {
    updateStatus({ taskId: task.id, status: newStatus });
  };

  const handleSaveEdit = async (
    tId: string,
    updates: {
      title: string;
      description?: string;
      priority: TaskPriority;
      dueDate?: string | null;
    }
  ) => {
    await updateTaskMutation({
      taskId: tId,
      data: updates,
    });
    setActionSuccessMsg('Task updated successfully.');
    refetch();
  };

  const handleAssignDeveloper = async (tId: string, developerUserId: string) => {
    await assignUserMutation({
      taskId: tId,
      developerId: developerUserId,
    });
    setActionSuccessMsg('Task reassigned successfully.');
    refetch();
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    try {
      await addCommentMutation({
        taskId: task.id,
        content: commentInput.trim(),
      });
      setCommentInput('');
      setActionSuccessMsg('Comment added to discussion.');
      refetch();
    } catch (err: any) {
      setActionErrorMsg(err?.message || 'Failed to post comment.');
    }
  };

  const handleSubmitWork = async (formData: { content: string; artifactsUrl?: string }) => {
    try {
      setIsSubmittingWork(true);
      setActionErrorMsg('');
      await taskService.submitWork(task.id, formData);
      setActionSuccessMsg('PR link submitted successfully! Task sent to your mentor for review.');
      await refetch();
    } catch (err: any) {
      setActionErrorMsg(err?.error?.message || err?.response?.data?.message || err?.message || 'Failed to submit work.');
    } finally {
      setIsSubmittingWork(false);
    }
  };

  const handleReviewSubmission = async (reviewData: {
    submissionId: string;
    verdict: 'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED';
    feedback: string;
  }) => {
    try {
      setIsReviewingWork(true);
      setActionErrorMsg('');
      await taskService.reviewSubmission(task.id, reviewData);
      setActionSuccessMsg(`Evaluation recorded with verdict: ${reviewData.verdict}`);
      refetch();
    } catch (err: any) {
      setActionErrorMsg(err?.response?.data?.message || err?.message || 'Failed to record review.');
    } finally {
      setIsReviewingWork(false);
    }
  };

  return (
    <div className="space-y-6 font-sans">
      {/* Back button */}
      <div>
        <Link
          to="/tasks"
          className="inline-flex items-center text-xs text-slate-500 hover:text-slate-800 transition-colors font-medium"
        >
          <ArrowLeft className="w-3.5 h-3.5 mr-1" />
          Back to Tasks Directory
        </Link>
      </div>

      {/* Notifications / Alerts */}
      {actionSuccessMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccessMsg}</span>
          </div>
          <button onClick={() => setActionSuccessMsg('')} className="text-emerald-600 hover:text-emerald-900 font-bold">
            ×
          </button>
        </div>
      )}

      {actionErrorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{actionErrorMsg}</span>
          </div>
          <button onClick={() => setActionErrorMsg('')} className="text-rose-600 hover:text-rose-900 font-bold">
            ×
          </button>
        </div>
      )}

      {/* Hero Header Card */}
      <div className="glass-surface rounded-2xl p-6 border border-[#e8e8e4] shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e8e8e4]/60 text-[#111111] font-bold text-lg shrink-0 clay-icon-bubble">
              <CheckSquare className="w-6 h-6 text-[#111111]" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl font-black text-slate-900">{task.title}</h1>
                <TaskStatusBadge status={task.status} />
                <TaskPriorityBadge priority={task.priority} />
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                {task.description || 'No description provided for this task.'}
              </p>
            </div>
          </div>

          {/* Quick Lifecycle Controls & Editing */}
          <div className="flex items-center gap-2 border-t lg:border-t-0 lg:border-l border-[#e8e8e4]/60 pt-3 lg:pt-0 lg:pl-6 shrink-0 flex-wrap">
            {isTeamLeadForTask && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditOpen(true)}
                  className="text-xs font-bold border-slate-200"
                >
                  <Edit className="w-3.5 h-3.5 mr-1" />
                  Edit Task
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAssignOpen(true)}
                  className="text-xs font-bold border-[#111111] text-[#111111] hover:bg-[#e8e8e4]/30"
                >
                  <UserCheck className="w-3.5 h-3.5 mr-1" />
                  Assign
                </Button>
              </>
            )}

            {isTaskPending && (isDeveloper || isAssignee) && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleStatusChange(TaskStatuses.IN_PROGRESS)}
                disabled={isUpdatingStatus}
                className="clay-btn-primary px-3 text-xs font-bold"
              >
                Start Work
              </Button>
            )}
            <Link to={`/projects/${task.projectId}`}>
              <Button variant="ghost" size="sm" className="text-xs font-semibold text-slate-600">
                View Project
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1 border-b border-[#e8e8e4] pb-1">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'overview'
              ? 'bg-[#111111] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          }`}
        >
          Task Overview
        </button>
        <button
          onClick={() => setActiveTab('submissions')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'submissions'
              ? 'bg-[#111111] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          }`}
        >
          Submissions ({submissions.length})
        </button>
        <button
          onClick={() => setActiveTab('subtasks')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'subtasks'
              ? 'bg-[#111111] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          }`}
        >
          Subtasks ({subtasks.length})
        </button>
        <button
          onClick={() => setActiveTab('comments')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'comments'
              ? 'bg-[#111111] text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
          }`}
        >
          Discussion ({comments.length})
        </button>
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-surface rounded-2xl p-6 border border-[#e8e8e4] shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-900">Task Scope & Details</h3>
              <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
                {task.description || 'No detailed specifications recorded.'}
              </p>

              <div className="pt-3 border-t border-[#e8e8e4]/60 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block font-medium">Project ID</span>
                  <span className="font-bold text-slate-800">{task.projectId}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Created Timestamp</span>
                  <span className="font-bold text-slate-800">
                    {new Date(task.createdAt).toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Submission / Review Panels based on Role & State */}
            {!isTaskVerified && (
              <>
                {/* Developer Work Submission Panel (PR Link) */}
                {(isDeveloper || isAssignee) && (
                  <TaskSubmissionPanel
                    taskId={task.id}
                    isSubmitting={isSubmittingWork}
                    isResubmission={(task.status as string) === 'REJECTED' || submissions.length > 0}
                    onSubmit={handleSubmitWork}
                  />
                )}

                {/* Mentor-only Quality Review Panel (Admin is observer) */}
                {isMentor && submissions.length > 0 && (
                  <TaskReviewPanel
                    taskId={task.id}
                    submissionId={submissions[0]!.id}
                    isReviewing={isReviewingWork}
                    onReview={handleReviewSubmission}
                  />
                )}
              </>
            )}
          </div>

          {/* Right Column: Meta Info & Governance */}
          <div className="space-y-4">
            <div className="glass-surface rounded-2xl p-6 border border-[#e8e8e4] shadow-xs space-y-4">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Assignment & Timeline
              </h4>

              <div className="space-y-3">
                <div>
                  <span className="text-[11px] text-slate-400 block font-medium">Assigned Lead / Contributor</span>
                  <div className="mt-1">
                    <TaskAssignee
                      name={(task as any).assigneeName || 'Assigned Developer'}
                      email={(task as any).assigneeEmail}
                    />
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-slate-400 block font-medium">Target Deadline</span>
                  <div className="mt-1">
                    <TaskDeadline dueDate={task.dueDate} status={task.status} />
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-slate-400 block font-medium">Priority Tier</span>
                  <div className="mt-1">
                    <TaskPriorityBadge priority={task.priority} />
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-slate-800">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span>Governance Rule: Self-Review Prevention</span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-500">
                Contributors cannot approve their own submissions. An authorized Mentor or Admin must evaluate deliverables before tasks advance to COMPLETED.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Submissions */}
      {activeTab === 'submissions' && (
        <div className="glass-surface rounded-2xl border border-[#e8e8e4] shadow-xs overflow-hidden">
          {submissions.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No deliverable submissions recorded for this task yet.
            </div>
          ) : (
            <div className="divide-y divide-[#e8e8e4]/40">
              {submissions.map((sub) => (
                <div key={sub.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold text-slate-900">{sub.content}</p>
                    <span className="text-[10px] text-slate-400">
                      Submitted on {new Date(sub.submittedAt).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {sub.artifactsUrl && (
                      <a
                        href={sub.artifactsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-[#111111] hover:underline"
                      >
                        Inspect Artifact
                      </a>
                    )}
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        sub.status === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {sub.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Subtasks */}
      {activeTab === 'subtasks' && (
        <div className="glass-surface rounded-2xl border border-[#e8e8e4] shadow-xs overflow-hidden">
          {subtasks.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No subtasks attached to this parent task.
            </div>
          ) : (
            <div className="divide-y divide-[#e8e8e4]/40">
              {subtasks.map((st) => (
                <div key={st.id} className="p-4 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">{st.title}</span>
                  <TaskStatusBadge status={st.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Discussion */}
      {activeTab === 'comments' && (
        <div className="glass-surface rounded-2xl p-6 border border-[#e8e8e4] shadow-xs space-y-5">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <MessageSquare className="w-4 h-4 text-slate-500" />
            <span>Task Discussion ({comments.length})</span>
          </div>

          {/* New Comment Input Box */}
          <form onSubmit={handlePostComment} className="flex gap-2.5">
            <input
              type="text"
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              placeholder="Post a query, update, or blocker note..."
              className="flex-1 h-9 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#111111]"
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isAddingComment || !commentInput.trim()}
              className="h-9 px-4 text-xs font-bold"
            >
              <Send className="w-3.5 h-3.5 mr-1" />
              Post
            </Button>
          </form>

          {/* Comment Threads */}
          {comments.length === 0 ? (
            <p className="text-xs text-slate-400">No discussion comments recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {comments.map((c) => (
                <div key={c.id} className="p-3.5 rounded-xl border border-slate-100 bg-white/70 text-xs">
                  <p className="text-slate-800 leading-relaxed font-medium">{c.content}</p>
                  <span className="block mt-1.5 text-[10px] text-slate-400">
                    {new Date(c.createdAt).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Edit Task Modal */}
      <EditTaskModal
        task={task}
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSave={handleSaveEdit}
        isSaving={isUpdatingTask}
      />

      {/* Assign Developer Modal */}
      <AssignTaskModal
        task={task}
        isOpen={isAssignOpen}
        onClose={() => setIsAssignOpen(false)}
        availableDevelopers={developers}
        onAssign={handleAssignDeveloper}
        isAssigning={isAssigningUser}
      />
    </div>
  );
}

export default TaskDetailPage;
