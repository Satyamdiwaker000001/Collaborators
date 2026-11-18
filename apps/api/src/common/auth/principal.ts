import type { Role } from './roles.js';

/**
 * Explicit resource assignment scope loaded for an authenticated user.
 * Defines the sets of resource IDs that the user is explicitly linked to.
 */
export interface UserAssignments {
  readonly teamIds: ReadonlySet<string>;
  readonly projectIds: ReadonlySet<string>;
  readonly assignedDeveloperIds: ReadonlySet<string>;
  readonly assignedInterviewIds: ReadonlySet<string>;
  readonly assignedExamSessionIds: ReadonlySet<string>;
  readonly assignedTaskIds: ReadonlySet<string>;
}

/**
 * Input helper for creating UserAssignments with arrays or sets.
 */
export interface UserAssignmentsInput {
  teamIds?: readonly string[] | ReadonlySet<string> | undefined;
  projectIds?: readonly string[] | ReadonlySet<string> | undefined;
  assignedDeveloperIds?: readonly string[] | ReadonlySet<string> | undefined;
  assignedInterviewIds?: readonly string[] | ReadonlySet<string> | undefined;
  assignedExamSessionIds?: readonly string[] | ReadonlySet<string> | undefined;
  assignedTaskIds?: readonly string[] | ReadonlySet<string> | undefined;
}

/**
 * Creates an immutable UserAssignments object.
 */
export function createUserAssignments(input?: UserAssignmentsInput | undefined): UserAssignments {
  return Object.freeze({
    teamIds: input?.teamIds instanceof Set ? input.teamIds : new Set(input?.teamIds ?? []),
    projectIds: input?.projectIds instanceof Set ? input.projectIds : new Set(input?.projectIds ?? []),
    assignedDeveloperIds:
      input?.assignedDeveloperIds instanceof Set
        ? input.assignedDeveloperIds
        : new Set(input?.assignedDeveloperIds ?? []),
    assignedInterviewIds:
      input?.assignedInterviewIds instanceof Set
        ? input.assignedInterviewIds
        : new Set(input?.assignedInterviewIds ?? []),
    assignedExamSessionIds:
      input?.assignedExamSessionIds instanceof Set
        ? input.assignedExamSessionIds
        : new Set(input?.assignedExamSessionIds ?? []),
    assignedTaskIds:
      input?.assignedTaskIds instanceof Set
        ? input.assignedTaskIds
        : new Set(input?.assignedTaskIds ?? []),
  });
}

/**
 * Authenticated User Principal.
 * Represents the verified user context attached to an authenticated request.
 * Contains user identity, locked role, and pre-resolved resource assignment scope.
 */
export interface AuthenticatedUser {
  readonly id: string;
  readonly email: string;
  readonly role: Role;
  readonly assignments: UserAssignments;
  readonly isActive: boolean;
}

/**
 * Creates an immutable AuthenticatedUser principal.
 */
export function createAuthenticatedUser(params: {
  id: string;
  email: string;
  role: Role;
  assignments?: UserAssignmentsInput | undefined;
  isActive?: boolean | undefined;
}): AuthenticatedUser {
  return Object.freeze({
    id: params.id,
    email: params.email,
    role: params.role,
    assignments: createUserAssignments(params.assignments),
    isActive: params.isActive ?? true,
  });
}
