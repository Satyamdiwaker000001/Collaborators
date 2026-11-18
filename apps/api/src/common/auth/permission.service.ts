import type { AuthenticatedUser } from './principal.js';
import type { Permission } from './permissions.js';
import { roleHasPermission } from './role-permissions.js';
import { Roles } from './roles.js';

/**
 * Standard resource context passed to evaluate resource-level authorization.
 */
export interface ResourceContext {
  /** The type of resource being accessed (e.g. 'user', 'team', 'task', 'project') */
  resourceType?: string | undefined;
  /** Explicit resource ID target */
  resourceId?: string | undefined;
  /** Direct owner/author/creator user ID of the target resource */
  ownerId?: string | undefined;
  /** Target user ID (e.g. for user profile or performance history requests) */
  targetUserId?: string | undefined;
  /** Team ID to which the resource belongs */
  teamId?: string | undefined;
  /** Project ID to which the resource belongs */
  projectId?: string | undefined;
  /** Explicit developer ID related to the resource */
  developerId?: string | undefined;
  /** Explicit interview ID */
  interviewId?: string | undefined;
  /** Explicit exam session ID */
  examSessionId?: string | undefined;
  /** Explicit assignee user ID (e.g. task assignee) */
  assigneeId?: string | undefined;
}

/**
 * Custom predicate function for dynamic or fine-grained resource rules.
 */
export type ResourceRule = (
  user: AuthenticatedUser,
  resource: ResourceContext,
) => boolean | Promise<boolean>;

/**
 * Context passed into the PermissionService for authorization decisions.
 */
export interface AuthorizationRequest {
  readonly user: AuthenticatedUser;
  readonly permission: Permission;
  readonly resource?: ResourceContext | undefined;
  readonly rule?: ResourceRule | undefined;
}

export interface AuthorizationResult {
  readonly allowed: boolean;
  readonly reason?: string | undefined;
}

/**
 * Reusable permission and resource authorization checking service.
 * Enforces:
 * 1. Deny by default.
 * 2. Active account validation.
 * 3. Role-based permission grant check.
 * 4. Resource-level assignment and ownership boundary enforcement.
 */
export class PermissionService {
  /**
   * Evaluates if the authenticated user has permission to perform an action on an optional resource.
   */
  public async authorize(request: AuthorizationRequest): Promise<AuthorizationResult> {
    const { user, permission, resource, rule } = request;

    // 1. Deny inactive accounts immediately
    if (!user || !user.isActive) {
      return { allowed: false, reason: 'User account is inactive or missing' };
    }

    // 2. Role permission check (Deny by default if role does not grant permission)
    if (!roleHasPermission(user.role, permission)) {
      return {
        allowed: false,
        reason: `Role ${user.role} does not possess permission ${permission}`,
      };
    }

    // 3. Admin has platform-wide authority
    if (user.role === Roles.ADMIN) {
      return { allowed: true };
    }

    // 4. If a custom resource rule is provided, evaluate it
    if (rule) {
      const ruleResult = await rule(user, resource ?? {});
      if (!ruleResult) {
        return {
          allowed: false,
          reason: 'Custom resource-level authorization rule evaluation failed',
        };
      }
    }

    // 5. If resource context is provided, enforce standard resource boundaries
    if (resource) {
      const boundaryResult = this.enforceResourceBoundaries(user, resource);
      if (!boundaryResult.allowed) {
        return boundaryResult;
      }
    }

    return { allowed: true };
  }

  /**
   * Synchronous check for pure role permission.
   */
  public hasPermission(user: AuthenticatedUser, permission: Permission): boolean {
    if (!user || !user.isActive) {
      return false;
    }
    return roleHasPermission(user.role, permission);
  }

  /**
   * Enforces role-specific resource boundaries based on the four locked roles.
   */
  private enforceResourceBoundaries(
    user: AuthenticatedUser,
    resource: ResourceContext,
  ): AuthorizationResult {
    switch (user.role) {
      case Roles.DEVELOPER:
        return this.enforceDeveloperBoundaries(user, resource);
      case Roles.MENTOR:
        return this.enforceMentorBoundaries(user, resource);
      case Roles.CANDIDATE:
        return this.enforceCandidateBoundaries(user, resource);
      case Roles.ADMIN:
        return { allowed: true };
      default:
        return { allowed: false, reason: 'Unrecognized user role' };
    }
  }

  /**
   * DEVELOPER: Must not access other developers' private data.
   * Can only access own resources (ownerId, targetUserId, or assigneeId) or assigned teams/projects.
   */
  private enforceDeveloperBoundaries(
    user: AuthenticatedUser,
    resource: ResourceContext,
  ): AuthorizationResult {
    // If resource targets a specific user (profile, history, tracking), it must be themselves
    if (resource.targetUserId && resource.targetUserId !== user.id) {
      return {
        allowed: false,
        reason: 'Developers cannot access private resources of another user',
      };
    }

    if (resource.developerId && resource.developerId !== user.id) {
      return {
        allowed: false,
        reason: 'Developers cannot access another developer specific resources',
      };
    }

    // If resource specifies an owner, verify ownership unless assigned
    if (resource.ownerId && resource.ownerId === user.id) {
      return { allowed: true };
    }

    // If resource is assigned to developer
    if (resource.assigneeId && resource.assigneeId === user.id) {
      return { allowed: true };
    }

    // If resource is associated with a team
    if (resource.teamId && !user.assignments.teamIds.has(resource.teamId)) {
      return {
        allowed: false,
        reason: 'Resource does not belong to any of the developer assigned teams',
      };
    }

    // If resource is associated with a project
    if (resource.projectId && !user.assignments.projectIds.has(resource.projectId)) {
      return {
        allowed: false,
        reason: 'Resource does not belong to any of the developer assigned projects',
      };
    }

    // If resource is a specific task ID
    if (
      resource.resourceType === 'task' &&
      resource.resourceId &&
      !user.assignments.assignedTaskIds.has(resource.resourceId) &&
      resource.ownerId !== user.id &&
      resource.assigneeId !== user.id
    ) {
      return {
        allowed: false,
        reason: 'Developer is not assigned to this task',
      };
    }

    return { allowed: true };
  }

  /**
   * MENTOR: Must only access resources within their assigned scope (assigned developers, teams, projects, examiner sessions).
   */
  private enforceMentorBoundaries(
    user: AuthenticatedUser,
    resource: ResourceContext,
  ): AuthorizationResult {
    // If mentor is accessing own resources (profile, own feedback)
    const isSelfTarget =
      (resource.targetUserId && resource.targetUserId === user.id) ||
      (resource.ownerId && resource.ownerId === user.id);

    // If accessing a specific developer's resources/performance/history
    const targetDevId = resource.developerId ?? resource.targetUserId;
    if (targetDevId && targetDevId !== user.id) {
      if (!user.assignments.assignedDeveloperIds.has(targetDevId)) {
        return {
          allowed: false,
          reason: 'Mentor is not assigned to this developer',
        };
      }
    }

    // Team scope check
    if (resource.teamId && !user.assignments.teamIds.has(resource.teamId) && !isSelfTarget) {
      return {
        allowed: false,
        reason: 'Mentor is not assigned to this team',
      };
    }

    // Project scope check
    if (resource.projectId && !user.assignments.projectIds.has(resource.projectId) && !isSelfTarget) {
      return {
        allowed: false,
        reason: 'Mentor is not assigned to this project',
      };
    }

    // Interview scope check
    if (
      resource.interviewId &&
      !user.assignments.assignedInterviewIds.has(resource.interviewId)
    ) {
      return {
        allowed: false,
        reason: 'Mentor is not assigned to this interview',
      };
    }

    // Exam session scope check (proctoring/exam monitoring)
    if (
      resource.examSessionId &&
      !user.assignments.assignedExamSessionIds.has(resource.examSessionId)
    ) {
      return {
        allowed: false,
        reason: 'Mentor is not assigned to monitor this exam session',
      };
    }

    return { allowed: true };
  }

  /**
   * CANDIDATE: Strictly limited to own candidate profile, own assessment attempt, and own documents.
   */
  private enforceCandidateBoundaries(
    user: AuthenticatedUser,
    resource: ResourceContext,
  ): AuthorizationResult {
    if (resource.targetUserId && resource.targetUserId !== user.id) {
      return {
        allowed: false,
        reason: 'Candidate cannot access another user or candidate resources',
      };
    }

    if (resource.ownerId && resource.ownerId !== user.id) {
      return {
        allowed: false,
        reason: 'Candidate can only access self-owned resources',
      };
    }

    return { allowed: true };
  }
}

export const permissionService = new PermissionService();
