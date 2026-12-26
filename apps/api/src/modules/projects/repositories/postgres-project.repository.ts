import { prisma } from '../../../infrastructure/database/prisma.service.js';

export interface CreateProjectDto {
  name: string;
  slug: string;
  description?: string | null | undefined;
  githubRepositoryUrl?: string | null | undefined;
  startDate?: Date | null | undefined;
  targetEndDate?: Date | null | undefined;
  createdBy: string;
}

export interface AssignProjectTeamDto {
  projectId: string;
  teamId: string;
  assignedBy: string;
}

export class PostgresProjectRepository {
  async findById(id: string) {
    return prisma.projects.findUnique({
      where: { id },
      include: {
        project_phases: {
          orderBy: { sequence_no: 'asc' },
        },
        project_team_assignments: {
          where: { ended_at: null },
          include: { teams: { select: { id: true, name: true, slug: true } } },
        },
        milestones: {
          orderBy: { due_date: 'asc' },
        },
      },
    });
  }

  async findBySlug(slug: string) {
    return prisma.projects.findUnique({
      where: { slug: slug.toLowerCase().trim() },
    });
  }

  async list(page: number = 1, limit: number = 20, allowedProjectIds: string[] | null = null) {
    const skip = (page - 1) * limit;
    const where =
      allowedProjectIds === null
        ? {}
        : { id: { in: allowedProjectIds } };

    const [total, items] = await Promise.all([
      prisma.projects.count({ where }),
      prisma.projects.findMany({
        where,
        skip,
        take: limit,
        orderBy: { created_at: 'desc' },
        include: {
          project_phases: {
            where: { status: 'UNLOCKED' },
            select: { phase_key: true, name: true, sequence_no: true },
          },
          _count: {
            select: { tasks: true, milestones: true },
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

  /** Returns high-level project progress metrics for authenticated users. */
  async getProgressTracker() {
    const projects = await prisma.projects.findMany({
      orderBy: { updated_at: 'desc' },
      select: {
        id: true,
        name: true,
        status: true,
        target_end_date: true,
        project_team_assignments: {
          where: { ended_at: null },
          take: 1,
          select: {
            teams: {
              select: { id: true, name: true },
            },
          },
        },
        project_phases: {
          where: { status: 'UNLOCKED' },
          take: 1,
          select: { name: true, sequence_no: true },
        },
        tasks: {
          where: { status: { not: 'CANCELLED' } },
          select: { status: true },
        },
      },
    });

    return projects.map((p) => {
      const totalTasks = p.tasks.length;
      const completedTasks = p.tasks.filter((t) => t.status === 'VERIFIED').length;
      const inProgressTasks = p.tasks.filter(
        (t) => t.status === 'IN_PROGRESS' || t.status === 'SUBMITTED',
      ).length;
      const progressPercent =
        totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
      const currentTeam = p.project_team_assignments[0]?.teams ?? null;
      const currentPhase = p.project_phases[0]?.name ?? null;

      return {
        projectId: p.id,
        projectName: p.name,
        status: p.status,
        team: currentTeam,
        currentPhase,
        targetEndDate: p.target_end_date,
        totalTasks,
        completedTasks,
        inProgressTasks,
        remainingTasks: Math.max(totalTasks - completedTasks, 0),
        progressPercent,
      };
    });
  }

  async create(data: CreateProjectDto) {
    // Creating a project triggers PostgreSQL seed_project_sdlc_phases()
    // which automatically inserts the 7 SDLC phases (PLANNING, ANALYSIS, DESIGN, DEVELOPMENT, TESTING, DEPLOYMENT, MAINTENANCE)
    return prisma.projects.create({
      data: {
        name: data.name,
        slug: data.slug.toLowerCase().trim(),
        description: data.description ?? null,
        github_repository_url: data.githubRepositoryUrl ?? null,
        start_date: data.startDate ?? null,
        target_end_date: data.targetEndDate ?? null,
        created_by: data.createdBy,
        status: 'PLANNING',
      },
      include: {
        project_phases: {
          orderBy: { sequence_no: 'asc' },
        },
      },
    });
  }

  async assignTeam(data: AssignProjectTeamDto) {
    // End any current active team assignment for this project
    await prisma.project_team_assignments.updateMany({
      where: { project_id: data.projectId, ended_at: null },
      data: { ended_at: new Date(), ended_by: data.assignedBy, change_reason: 'Reassigned' },
    });

    return prisma.project_team_assignments.create({
      data: {
        project_id: data.projectId,
        team_id: data.teamId,
        assigned_by: data.assignedBy,
      },
      include: {
        teams: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  async findProjectPhases(projectId: string) {
    return prisma.project_phases.findMany({
      where: { project_id: projectId },
      orderBy: { sequence_no: 'asc' },
    });
  }

  async update(
    id: string,
    data: {
      name?: string | undefined;
      description?: string | null | undefined;
      githubRepositoryUrl?: string | null | undefined;
      status?: 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'ARCHIVED' | undefined;
      startDate?: Date | null | undefined;
      targetEndDate?: Date | null | undefined;
    },
  ) {
    return prisma.projects.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.githubRepositoryUrl !== undefined
          ? { github_repository_url: data.githubRepositoryUrl }
          : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.startDate !== undefined ? { start_date: data.startDate } : {}),
        ...(data.targetEndDate !== undefined ? { target_end_date: data.targetEndDate } : {}),
        updated_at: new Date(),
      },
    });
  }

  async archive(id: string) {
    return prisma.projects.update({
      where: { id },
      data: { status: 'ARCHIVED', updated_at: new Date() },
    });
  }

  async delete(id: string) {
    return prisma.projects.delete({ where: { id } });
  }
}

export const postgresProjectRepository = new PostgresProjectRepository();
