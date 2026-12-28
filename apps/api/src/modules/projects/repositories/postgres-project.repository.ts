import { prisma } from '../../../infrastructure/database/prisma.service.js';
import { AppError } from '../../../utils/app-error.js';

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

  /** Returns org-wide leaderboard metrics derived from the same live tasks and teams as the tracker. */
  async getLeaderboard() {
    const [trackerItems, developers, assignments] = await Promise.all([
      this.getProgressTracker(),
      prisma.public_users.findMany({
        where: { role: 'DEVELOPER', account_status: 'ACTIVE' },
        select: {
          id: true,
          full_name: true,
          email: true,
          avatar_path: true,
        },
      }),
      prisma.task_assignments.findMany({
        where: {
          ended_at: null,
          tasks: { status: { not: 'CANCELLED' } },
        },
        select: {
          developer_user_id: true,
          tasks: {
            select: {
              project_id: true,
              status: true,
              priority: true,
            },
          },
        },
      }),
    ]);

    const projectTeamMap = new Map<string, string>();
    const teamStandingsMap = new Map<
      string,
      {
        teamId: string;
        teamName: string;
        projectCount: number;
        totalTasks: number;
        completedTasks: number;
        inProgressTasks: number;
        remainingTasks: number;
        progressPercent: number;
      }
    >();

    for (const item of trackerItems) {
      if (!item.team) continue;
      projectTeamMap.set(item.projectId, item.team.name);

      const existing = teamStandingsMap.get(item.team.id) ?? {
        teamId: item.team.id,
        teamName: item.team.name,
        projectCount: 0,
        totalTasks: 0,
        completedTasks: 0,
        inProgressTasks: 0,
        remainingTasks: 0,
        progressPercent: 0,
      };
      existing.projectCount += 1;
      existing.totalTasks += item.totalTasks;
      existing.completedTasks += item.completedTasks;
      existing.inProgressTasks += item.inProgressTasks;
      existing.remainingTasks += item.remainingTasks;
      existing.progressPercent =
        existing.totalTasks > 0
          ? Math.round((existing.completedTasks / existing.totalTasks) * 100)
          : 0;
      teamStandingsMap.set(item.team.id, existing);
    }

    const devMap = new Map<
      string,
      {
        userId: string;
        name: string;
        email: string;
        avatarUrl: string | null;
        score: number;
        completedTasks: number;
        inProgressTasks: number;
        teamName: string | null;
      }
    >();

    for (const dev of developers) {
      devMap.set(dev.id, {
        userId: dev.id,
        name: dev.full_name || dev.email,
        email: dev.email,
        avatarUrl: dev.avatar_path,
        score: 0,
        completedTasks: 0,
        inProgressTasks: 0,
        teamName: null,
      });
    }

    let totalCompleted = 0;

    for (const a of assignments) {
      const record = devMap.get(a.developer_user_id);
      if (!record) continue;

      if (!record.teamName) {
        record.teamName = projectTeamMap.get(a.tasks.project_id) ?? null;
      }

      if (a.tasks.status === 'VERIFIED') {
        totalCompleted += 1;
        record.completedTasks += 1;
        let pts = 20;
        if (a.tasks.priority === 'URGENT') pts += 30;
        else if (a.tasks.priority === 'HIGH') pts += 20;
        else if (a.tasks.priority === 'MEDIUM') pts += 10;
        else if (a.tasks.priority === 'LOW') pts += 5;
        record.score += pts;
      } else if (a.tasks.status === 'IN_PROGRESS' || a.tasks.status === 'SUBMITTED') {
        record.inProgressTasks += 1;
        record.score += 5;
      }
    }

    const developersRanked = Array.from(devMap.values())
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return b.completedTasks - a.completedTasks;
      })
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

    const topScore = developersRanked[0]?.score ?? 0;
    const averageScore =
      developersRanked.length > 0
        ? Math.round(
            developersRanked.reduce((acc, r) => acc + r.score, 0) / developersRanked.length,
          )
        : 0;

    const teamStandings = Array.from(teamStandingsMap.values()).sort((a, b) => {
      if (b.progressPercent !== a.progressPercent) return b.progressPercent - a.progressPercent;
      return b.completedTasks - a.completedTasks;
    });

    return {
      developers: developersRanked,
      teamStandings,
      summary: {
        rankedCount: developersRanked.length,
        topScore,
        averageScore,
        totalCompleted,
      },
    };
  }

  /** Returns diagnostic task, priority, and team throughput analytics for admins and mentors. */
  async getAnalytics(options: { window?: string | undefined; teamId?: string | undefined } = {}) {
    const windowKey = (options.window || 'ALL').toUpperCase();
    const now = new Date();
    let sinceDate: Date | null = null;

    if (windowKey === '30D') {
      sinceDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (windowKey === '90D') {
      sinceDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    } else if (windowKey === 'YEAR') {
      sinceDate = new Date(now.getFullYear(), 0, 1);
    }

    const [trackerItems, tasks] = await Promise.all([
      this.getProgressTracker(),
      prisma.tasks.findMany({
        where: {
          status: { not: 'CANCELLED' },
          ...(sinceDate ? { created_at: { gte: sinceDate } } : {}),
        },
        select: {
          id: true,
          project_id: true,
          status: true,
          priority: true,
          due_at: true,
        },
      }),
    ]);

    const projectTeamMap = new Map<string, { id: string; name: string }>();
    const teamsMap = new Map<string, string>();
    for (const item of trackerItems) {
      if (item.team) {
        projectTeamMap.set(item.projectId, item.team);
        teamsMap.set(item.team.id, item.team.name);
      }
    }

    const filteredTasks =
      options.teamId && options.teamId !== 'ALL'
        ? tasks.filter((t) => projectTeamMap.get(t.project_id)?.id === options.teamId)
        : tasks;

    const statusCounts = {
      PENDING: 0,
      IN_PROGRESS: 0,
      SUBMITTED: 0,
      REJECTED: 0,
      VERIFIED: 0,
    };

    const priorityCounts = {
      URGENT: 0,
      HIGH: 0,
      MEDIUM: 0,
      LOW: 0,
    };

    let overdueCount = 0;
    const teamMetricsMap = new Map<
      string,
      {
        teamId: string;
        teamName: string;
        total: number;
        pending: number;
        inProgress: number;
        submitted: number;
        rejected: number;
        verified: number;
        overdue: number;
        verificationRate: number;
      }
    >();

    for (const [id, name] of teamsMap.entries()) {
      if (options.teamId && options.teamId !== 'ALL' && id !== options.teamId) continue;
      teamMetricsMap.set(id, {
        teamId: id,
        teamName: name,
        total: 0,
        pending: 0,
        inProgress: 0,
        submitted: 0,
        rejected: 0,
        verified: 0,
        overdue: 0,
        verificationRate: 0,
      });
    }

    for (const t of filteredTasks) {
      if (t.status in statusCounts) {
        statusCounts[t.status as keyof typeof statusCounts] += 1;
      }
      if (t.priority in priorityCounts) {
        priorityCounts[t.priority as keyof typeof priorityCounts] += 1;
      }

      const isOverdue = Boolean(t.due_at && t.due_at < now && t.status !== 'VERIFIED');
      if (isOverdue) overdueCount += 1;

      const team = projectTeamMap.get(t.project_id);
      if (team && teamMetricsMap.has(team.id)) {
        const m = teamMetricsMap.get(team.id)!;
        m.total += 1;
        if (t.status === 'PENDING') m.pending += 1;
        else if (t.status === 'IN_PROGRESS') m.inProgress += 1;
        else if (t.status === 'SUBMITTED') m.submitted += 1;
        else if (t.status === 'REJECTED') m.rejected += 1;
        else if (t.status === 'VERIFIED') m.verified += 1;
        if (isOverdue) m.overdue += 1;
        m.verificationRate = m.total > 0 ? Math.round((m.verified / m.total) * 100) : 0;
      }
    }

    const total = filteredTasks.length;
    const verificationRate = total > 0 ? Math.round((statusCounts.VERIFIED / total) * 100) : 0;
    const rejectionRate =
      statusCounts.VERIFIED + statusCounts.REJECTED > 0
        ? Math.round((statusCounts.REJECTED / (statusCounts.VERIFIED + statusCounts.REJECTED)) * 100)
        : 0;

    return {
      window: windowKey,
      teams: Array.from(teamsMap.entries()).map(([id, name]) => ({ id, name })),
      summary: {
        totalTasks: total,
        verificationRate,
        rejectionRate,
        overdueCount,
        awaitingReview: statusCounts.SUBMITTED,
      },
      statusCounts,
      priorityCounts,
      teamMetrics: Array.from(teamMetricsMap.values()).sort((a, b) => b.total - a.total),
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

  async listUnassignedProjects() {
    return prisma.projects.findMany({
      where: {
        project_team_assignments: { none: { ended_at: null } },
      },
      orderBy: { created_at: 'desc' },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        target_end_date: true,
      },
    });
  }

  async listUnassignedTeams() {
    return prisma.teams.findMany({
      where: {
        project_team_assignments: { none: { ended_at: null } },
      },
      orderBy: { created_at: 'desc' },
      select: {
        id: true,
        name: true,
        slug: true,
      },
    });
  }

  async assignTeam(data: AssignProjectTeamDto) {
    const [activeForProject, activeForTeam] = await Promise.all([
      prisma.project_team_assignments.findFirst({
        where: { project_id: data.projectId, ended_at: null },
        include: { teams: { select: { name: true } } },
      }),
      prisma.project_team_assignments.findFirst({
        where: { team_id: data.teamId, ended_at: null },
        include: { projects: { select: { name: true } } },
      }),
    ]);

    if (activeForProject) {
      throw new AppError(
        409,
        `This project is already assigned to team "${activeForProject.teams.name}".`,
      );
    }
    if (activeForTeam) {
      throw new AppError(
        409,
        `This team is already assigned to project "${activeForTeam.projects.name}".`,
      );
    }

    return prisma.project_team_assignments.create({
      data: {
        project_id: data.projectId,
        team_id: data.teamId,
        assigned_by: data.assignedBy,
      },
      include: {
        teams: { select: { id: true, name: true, slug: true } },
        projects: { select: { id: true, name: true, slug: true } },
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
