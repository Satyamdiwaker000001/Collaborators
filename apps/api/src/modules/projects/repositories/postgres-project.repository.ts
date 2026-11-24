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

  async list(page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const [total, items] = await Promise.all([
      prisma.projects.count(),
      prisma.projects.findMany({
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
}

export const postgresProjectRepository = new PostgresProjectRepository();
