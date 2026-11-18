import { randomUUID } from 'node:crypto';
import type {
  Milestone,
  Task,
  TaskActivity,
  TaskAssignment,
  TaskComment,
  TaskDependency,
  TaskReview,
  TaskSubmission,
} from '../domain/task.types.js';
import type {
  IMilestoneRepository,
  ITaskRepository,
  PaginatedResult,
  TaskFilterCriteria,
} from './task-repository.interface.js';

export class InMemoryMilestoneRepository implements IMilestoneRepository {
  private milestones: Map<string, Milestone> = new Map();

  async findById(id: string): Promise<Milestone | null> {
    const m = this.milestones.get(id);
    if (!m || m.deletedAt !== null) {
      return null;
    }
    return { ...m };
  }

  async findByProject(projectId: string): Promise<Milestone[]> {
    const list: Milestone[] = [];
    for (const m of this.milestones.values()) {
      if (m.projectId === projectId && m.deletedAt === null) {
        list.push({ ...m });
      }
    }
    list.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    return list;
  }

  async create(
    data: Omit<Milestone, 'id' | 'completionPercentage' | 'createdAt' | 'updatedAt' | 'deletedAt'>,
  ): Promise<Milestone> {
    const now = new Date();
    const milestone: Milestone = {
      ...data,
      id: randomUUID(),
      completionPercentage: 0,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    this.milestones.set(milestone.id, { ...milestone });
    return { ...milestone };
  }

  async update(
    id: string,
    patch: Partial<Omit<Milestone, 'id' | 'projectId' | 'createdById' | 'createdAt'>>,
  ): Promise<Milestone | null> {
    const m = this.milestones.get(id);
    if (!m || m.deletedAt !== null) {
      return null;
    }
    const updated: Milestone = {
      ...m,
      ...patch,
      updatedAt: new Date(),
    };
    this.milestones.set(id, { ...updated });
    return { ...updated };
  }

  async softDelete(id: string): Promise<boolean> {
    const m = this.milestones.get(id);
    if (!m || m.deletedAt !== null) {
      return false;
    }
    m.deletedAt = new Date();
    m.updatedAt = new Date();
    this.milestones.set(id, m);
    return true;
  }

  clear(): void {
    this.milestones.clear();
  }
}

export class InMemoryTaskRepository implements ITaskRepository {
  private tasks: Map<string, Task> = new Map();
  private assignments: Map<string, TaskAssignment> = new Map();
  private dependencies: Map<string, TaskDependency> = new Map();
  private submissions: Map<string, TaskSubmission> = new Map();
  private reviews: Map<string, TaskReview> = new Map();
  private comments: Map<string, TaskComment> = new Map();
  private activities: Map<string, TaskActivity> = new Map();

  async findById(id: string): Promise<Task | null> {
    const t = this.tasks.get(id);
    if (!t || t.deletedAt !== null) {
      return null;
    }
    return { ...t };
  }

  async findMany(
    criteria: TaskFilterCriteria,
    scope?: {
      projectIds?: string[] | undefined;
      assignedTaskIds?: string[] | undefined;
    },
  ): Promise<PaginatedResult<Task>> {
    let result = Array.from(this.tasks.values()).filter((t) => t.deletedAt === null);

    // Apply scoping
    if (scope?.projectIds !== undefined) {
      const allowedProjects = new Set(scope.projectIds);
      result = result.filter((t) => allowedProjects.has(t.projectId));
    }

    if (scope?.assignedTaskIds !== undefined) {
      const allowedTasks = new Set(scope.assignedTaskIds);
      result = result.filter((t) => allowedTasks.has(t.id));
    }

    // Filter by criteria
    if (criteria.projectId) {
      result = result.filter((t) => t.projectId === criteria.projectId);
    }

    if (criteria.milestoneId) {
      result = result.filter((t) => t.milestoneId === criteria.milestoneId);
    }

    if (criteria.parentTaskId !== undefined) {
      result = result.filter((t) => t.parentTaskId === criteria.parentTaskId);
    }

    if (criteria.status) {
      result = result.filter((t) => t.status === criteria.status);
    }

    if (criteria.priority) {
      result = result.filter((t) => t.priority === criteria.priority);
    }

    if (criteria.assigneeId) {
      const activeTaskIds = new Set(
        Array.from(this.assignments.values())
          .filter((a) => a.userId === criteria.assigneeId && a.unassignedAt === null)
          .map((a) => a.taskId),
      );
      result = result.filter((t) => activeTaskIds.has(t.id));
    }

    if (criteria.search) {
      const term = criteria.search.toLowerCase();
      result = result.filter(
        (t) =>
          t.title.toLowerCase().includes(term) ||
          (t.description && t.description.toLowerCase().includes(term)),
      );
    }

    // Sort
    const sortBy = criteria.sortBy ?? 'createdAt';
    const sortOrder = criteria.sortOrder ?? 'desc';
    result.sort((a, b) => {
      let valA: string | number;
      let valB: string | number;

      if (sortBy === 'title') {
        valA = a.title.toLowerCase();
        valB = b.title.toLowerCase();
      } else if (sortBy === 'startDate') {
        valA = a.startDate ?? '';
        valB = b.startDate ?? '';
      } else if (sortBy === 'dueDate') {
        valA = a.dueDate ?? '';
        valB = b.dueDate ?? '';
      } else if (sortBy === 'priority') {
        valA = a.priority;
        valB = b.priority;
      } else if (sortBy === 'status') {
        valA = a.status;
        valB = b.status;
      } else if (sortBy === 'updatedAt') {
        valA = a.updatedAt.getTime();
        valB = b.updatedAt.getTime();
      } else {
        valA = a.createdAt.getTime();
        valB = b.createdAt.getTime();
      }

      if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
      if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    const total = result.length;
    const page = criteria.page ?? 1;
    const limit = criteria.limit ?? 20;
    const startIndex = (page - 1) * limit;
    const paginated = result.slice(startIndex, startIndex + limit).map((t) => ({ ...t }));

    return {
      data: paginated,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async create(
    data: Omit<Task, 'id' | 'completedAt' | 'archivedAt' | 'createdAt' | 'updatedAt' | 'deletedAt'>,
  ): Promise<Task> {
    const now = new Date();
    const task: Task = {
      ...data,
      id: randomUUID(),
      completedAt: null,
      archivedAt: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    this.tasks.set(task.id, { ...task });
    return { ...task };
  }

  async update(
    id: string,
    patch: Partial<Omit<Task, 'id' | 'projectId' | 'createdById' | 'createdAt'>>,
    allowDeleted = false,
  ): Promise<Task | null> {
    const t = this.tasks.get(id);
    if (!t || (!allowDeleted && t.deletedAt !== null)) {
      return null;
    }
    const updated: Task = {
      ...t,
      ...patch,
      updatedAt: new Date(),
    };
    this.tasks.set(id, { ...updated });
    return { ...updated };
  }

  async softDelete(id: string): Promise<boolean> {
    const t = this.tasks.get(id);
    if (!t || t.deletedAt !== null) {
      return false;
    }
    t.deletedAt = new Date();
    t.updatedAt = new Date();
    this.tasks.set(id, t);
    return true;
  }

  async findSubtasks(parentTaskId: string): Promise<Task[]> {
    const list: Task[] = [];
    for (const t of this.tasks.values()) {
      if (t.parentTaskId === parentTaskId && t.deletedAt === null && t.archivedAt === null) {
        list.push({ ...t });
      }
    }
    list.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    return list;
  }

  async findByMilestone(milestoneId: string, includeArchivedAndDeleted = false): Promise<Task[]> {
    const list: Task[] = [];
    for (const t of this.tasks.values()) {
      if (t.milestoneId === milestoneId) {
        if (includeArchivedAndDeleted || (t.deletedAt === null && t.archivedAt === null)) {
          list.push({ ...t });
        }
      }
    }
    return list;
  }

  // --- Assignments ---
  async findActiveAssignment(taskId: string, userId: string): Promise<TaskAssignment | null> {
    for (const a of this.assignments.values()) {
      if (a.taskId === taskId && a.userId === userId && a.unassignedAt === null) {
        return { ...a };
      }
    }
    return null;
  }

  async findAssignmentsByTask(taskId: string, activeOnly = false): Promise<TaskAssignment[]> {
    const list: TaskAssignment[] = [];
    for (const a of this.assignments.values()) {
      if (a.taskId === taskId && (!activeOnly || a.unassignedAt === null)) {
        list.push({ ...a });
      }
    }
    list.sort((a, b) => b.assignedAt.getTime() - a.assignedAt.getTime());
    return list;
  }

  async findAssignmentsByUser(userId: string, activeOnly = false): Promise<TaskAssignment[]> {
    const list: TaskAssignment[] = [];
    for (const a of this.assignments.values()) {
      if (a.userId === userId && (!activeOnly || a.unassignedAt === null)) {
        list.push({ ...a });
      }
    }
    list.sort((a, b) => b.assignedAt.getTime() - a.assignedAt.getTime());
    return list;
  }

  async createAssignment(taskId: string, userId: string, assignedById: string): Promise<TaskAssignment> {
    const existing = await this.findActiveAssignment(taskId, userId);
    if (existing) {
      return { ...existing };
    }
    const now = new Date();
    const assignment: TaskAssignment = {
      id: randomUUID(),
      taskId,
      userId,
      assignedById,
      assignedAt: now,
      unassignedAt: null,
      createdAt: now,
    };
    this.assignments.set(assignment.id, { ...assignment });
    return { ...assignment };
  }

  async endAssignment(taskId: string, userId: string): Promise<TaskAssignment | null> {
    for (const a of this.assignments.values()) {
      if (a.taskId === taskId && a.userId === userId && a.unassignedAt === null) {
        a.unassignedAt = new Date();
        this.assignments.set(a.id, { ...a });
        return { ...a };
      }
    }
    return null;
  }

  // --- Dependencies ---
  async addDependency(taskId: string, dependsOnTaskId: string, createdById: string): Promise<TaskDependency> {
    const dep: TaskDependency = {
      id: randomUUID(),
      taskId,
      dependsOnTaskId,
      createdById,
      createdAt: new Date(),
    };
    this.dependencies.set(dep.id, { ...dep });
    return { ...dep };
  }

  async removeDependency(taskId: string, dependsOnTaskId: string): Promise<boolean> {
    for (const [id, d] of this.dependencies.entries()) {
      if (d.taskId === taskId && d.dependsOnTaskId === dependsOnTaskId) {
        this.dependencies.delete(id);
        return true;
      }
    }
    return false;
  }

  async getDependencies(taskId: string): Promise<TaskDependency[]> {
    const list: TaskDependency[] = [];
    for (const d of this.dependencies.values()) {
      if (d.taskId === taskId) {
        list.push({ ...d });
      }
    }
    return list;
  }

  async getDependents(taskId: string): Promise<TaskDependency[]> {
    const list: TaskDependency[] = [];
    for (const d of this.dependencies.values()) {
      if (d.dependsOnTaskId === taskId) {
        list.push({ ...d });
      }
    }
    return list;
  }

  private submissionSeq = 0;

  // --- Submissions & Reviews ---
  async createSubmission(
    data: Omit<TaskSubmission, 'id' | 'submittedAt' | 'createdAt'>,
  ): Promise<TaskSubmission> {
    const now = new Date(Date.now() + ++this.submissionSeq);
    const sub: TaskSubmission = {
      ...data,
      id: randomUUID(),
      submittedAt: now,
      createdAt: now,
    };
    this.submissions.set(sub.id, { ...sub });
    return { ...sub };
  }

  async findSubmissionById(submissionId: string): Promise<TaskSubmission | null> {
    const sub = this.submissions.get(submissionId);
    return sub ? { ...sub } : null;
  }

  async findSubmissionsByTask(taskId: string): Promise<TaskSubmission[]> {
    const list: TaskSubmission[] = [];
    for (const s of this.submissions.values()) {
      if (s.taskId === taskId) {
        list.push({ ...s });
      }
    }
    list.sort((a, b) => {
      const timeDiff = b.submittedAt.getTime() - a.submittedAt.getTime();
      if (timeDiff !== 0) return timeDiff;
      return b.createdAt.getTime() - a.createdAt.getTime();
    });
    return list;
  }

  async findLatestSubmission(taskId: string): Promise<TaskSubmission | null> {
    const subs = await this.findSubmissionsByTask(taskId);
    return subs[0] ?? null;
  }

  async createReview(data: Omit<TaskReview, 'id' | 'reviewedAt' | 'createdAt'>): Promise<TaskReview> {
    const now = new Date();
    const rev: TaskReview = {
      ...data,
      id: randomUUID(),
      reviewedAt: now,
      createdAt: now,
    };
    this.reviews.set(rev.id, { ...rev });
    return { ...rev };
  }

  async findReviewsByTask(taskId: string): Promise<TaskReview[]> {
    const list: TaskReview[] = [];
    for (const r of this.reviews.values()) {
      if (r.taskId === taskId) {
        list.push({ ...r });
      }
    }
    list.sort((a, b) => b.reviewedAt.getTime() - a.reviewedAt.getTime());
    return list;
  }

  async findReviewsBySubmission(submissionId: string): Promise<TaskReview[]> {
    const list: TaskReview[] = [];
    for (const r of this.reviews.values()) {
      if (r.submissionId === submissionId) {
        list.push({ ...r });
      }
    }
    list.sort((a, b) => b.reviewedAt.getTime() - a.reviewedAt.getTime());
    return list;
  }

  // --- Comments ---
  async createComment(data: Omit<TaskComment, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>): Promise<TaskComment> {
    const now = new Date();
    const comm: TaskComment = {
      ...data,
      id: randomUUID(),
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    this.comments.set(comm.id, { ...comm });
    return { ...comm };
  }

  async findCommentsByTask(taskId: string): Promise<TaskComment[]> {
    const list: TaskComment[] = [];
    for (const c of this.comments.values()) {
      if (c.taskId === taskId && c.deletedAt === null) {
        list.push({ ...c });
      }
    }
    list.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    return list;
  }

  // --- Activity Log ---
  async logActivity(data: Omit<TaskActivity, 'id' | 'createdAt'>): Promise<TaskActivity> {
    const act: TaskActivity = {
      ...data,
      id: randomUUID(),
      createdAt: new Date(),
    };
    this.activities.set(act.id, { ...act });
    return { ...act };
  }

  async findActivityByTask(taskId: string): Promise<TaskActivity[]> {
    const list: TaskActivity[] = [];
    for (const a of this.activities.values()) {
      if (a.taskId === taskId) {
        list.push({ ...a });
      }
    }
    list.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return list;
  }

  clear(): void {
    this.tasks.clear();
    this.assignments.clear();
    this.dependencies.clear();
    this.submissions.clear();
    this.reviews.clear();
    this.comments.clear();
    this.activities.clear();
  }
}

