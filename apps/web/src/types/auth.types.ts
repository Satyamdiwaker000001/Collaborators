export const Roles = {
  ADMIN: 'ADMIN',
  MENTOR: 'MENTOR',
  DEVELOPER: 'DEVELOPER',
} as const;

export type Role = (typeof Roles)[keyof typeof Roles];

export const ALL_ROLES: readonly Role[] = [
  Roles.ADMIN,
  Roles.MENTOR,
  Roles.DEVELOPER,
];

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: Role;
  firstName?: string | null;
  lastName?: string | null;
  displayName?: string | null;
  isActive: boolean;
  assignments?: {
    teamIds?: string[];
    projectIds?: string[];
    assignedTaskIds?: string[];
  };
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
