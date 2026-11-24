import { prisma } from '../../../infrastructure/database/prisma.service.js';

export interface CreateTaskDto {
  projectId: string;
  phaseId: string;
  title: string;
  description?: string | null | undefined;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' | undefined;
  dueAt?: Date | null | undefined;
  createdBy: string;
}

export interface AssignTaskDto {
  taskId: string;
  developerUserId: string;
  assignedBy: string;
}

export class PostgresTaskRepository {
  async findById(id: string) {
    return prisma.tasks.findUnique({
      where: { id },
      include: {
        project_phases: { select: { id: true, phase_key: true, name: true, sequence_no: true } },
        projects: { select: { id: true, name: true, slug: true } },
        task_assignments: {
          where: { ended_at: null },
          include: { users_task_assignments_developer_user_idTousers: { select: { id: true, full_name: true, email: true } } },
        },
        task_submissions: {
          orderBy: { submission_no: 'desc' },
        },
      },
    });
  }

  async listByProject(projectId: string, page: number = 1, limit: number = 30) {
    const skip = (page - 1) * limit;
    const [total, items] = await Promise.all([
      prisma.tasks.count({ where: { project_id: projectId } }),
      prisma.tasks.findMany({
        where: { project_id: projectId },
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
        include: {
          project_phases: { select: { phase_key: true, name: true } },
          task_assignments: {
            where: { ended_at: null },
            select: { developer_user_id: true },
          },
        },
      }),
    ]);

    return {
      data: items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async create(data: CreateTaskDto) {
    return prisma.tasks.create({
      data: {
        project_id: data.projectId,
        phase_id: data.phaseId,
        title: data.title,
        description: data.description ?? null,
        priority: data.priority || 'MEDIUM',
        due_at: data.dueAt ?? null,
        created_by: data.createdBy,
        status: 'PENDING',
      },
      include: {
        project_phases: true,
      },
    });
  }

  async assign(data: AssignTaskDto) {
    // End any current active assignment for this task
    await prisma.task_assignments.updateMany({
      where: { task_id: data.taskId, ended_at: null },
      data: { ended_at: new Date(), ended_by: data.assignedBy, reason: 'Reassigned' },
    });

    return prisma.task_assignments.create({
      data: {
        task_id: data.taskId,
        developer_user_id: data.developerUserId,
        assigned_by: data.assignedBy,
      },
      include: {
        users_task_assignments_developer_user_idTousers: { select: { id: true, full_name: true, email: true } },
      },
    });
  }

  async updateStatus(taskId: string, status: 'PENDING' | 'IN_PROGRESS' | 'SUBMITTED' | 'REJECTED' | 'VERIFIED' | 'CANCELLED') {
    const data: any = { status };
    if (status === 'VERIFIED') data.verified_at = new Date();
    if (status === 'SUBMITTED' || status === 'VERIFIED') data.completed_at = new Date();

    return prisma.tasks.update({
      where: { id: taskId },
      data,
    });
  }
}

export const postgresTaskRepository = new PostgresTaskRepository();
