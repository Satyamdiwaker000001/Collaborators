export const TeamStatuses = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  ARCHIVED: 'ARCHIVED',
} as const;

export type TeamStatus = (typeof TeamStatuses)[keyof typeof TeamStatuses];

export const ALL_TEAM_STATUSES: readonly TeamStatus[] = Object.freeze(
  Object.values(TeamStatuses),
);

export function isTeamStatus(value: unknown): value is TeamStatus {
  return typeof value === 'string' && (ALL_TEAM_STATUSES as readonly string[]).includes(value);
}

/**
 * Team entity
 */
export interface Team {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  status: TeamStatus;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
}

/**
 * Team Membership record (for Developers)
 * Tracks membership history: active when leftAt is null.
 */
export interface TeamMembership {
  id: string;
  teamId: string;
  userId: string;
  joinedAt: Date;
  leftAt: Date | null;
  assignedBy: string;
  createdAt: Date;
}

/**
 * Mentor Assignment record
 * Tracks mentor assignment to teams: active when isActive is true (and endedAt is null).
 */
export interface MentorAssignment {
  id: string;
  mentorId: string;
  teamId: string;
  assignedBy: string;
  assignedAt: Date;
  endedAt: Date | null;
  isActive: boolean;
}

/**
 * Member details projected for API responses
 */
export interface TeamMemberResponse {
  membershipId: string;
  userId: string;
  email: string;
  firstName: string;
  lastName: string | null;
  displayName: string | null;
  joinedAt: string;
  leftAt: string | null;
  isActive: boolean;
  assignedBy: string;
}

/**
 * Mentor details projected for API responses
 */
export interface TeamMentorResponse {
  assignmentId: string;
  mentorId: string;
  email: string;
  firstName: string;
  lastName: string | null;
  displayName: string | null;
  assignedAt: string;
  endedAt: string | null;
  isActive: boolean;
  assignedBy: string;
}

/**
 * Full Team Response DTO with members and mentors summaries
 */
export interface TeamResponse {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  status: TeamStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  activeMemberCount?: number | undefined;
  activeMentorCount?: number | undefined;
  mentors?: TeamMentorResponse[] | undefined;
  members?: TeamMemberResponse[] | undefined;
}

export function toTeamResponse(
  team: Team,
  options?: {
    activeMemberCount?: number | undefined;
    activeMentorCount?: number | undefined;
    mentors?: TeamMentorResponse[] | undefined;
    members?: TeamMemberResponse[] | undefined;
  },
): TeamResponse {
  return {
    id: team.id,
    name: team.name,
    code: team.code,
    description: team.description,
    status: team.status,
    createdBy: team.createdBy,
    createdAt: team.createdAt.toISOString(),
    updatedAt: team.updatedAt.toISOString(),
    ...(options?.activeMemberCount !== undefined ? { activeMemberCount: options.activeMemberCount } : {}),
    ...(options?.activeMentorCount !== undefined ? { activeMentorCount: options.activeMentorCount } : {}),
    ...(options?.mentors !== undefined ? { mentors: options.mentors } : {}),
    ...(options?.members !== undefined ? { members: options.members } : {}),
  };
}

