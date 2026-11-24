import type { User } from '../domain/user.types.js';
import type { ListUsersQueryDto } from '../dto/user.schemas.js';

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * Repository interface for User persistence.
 * Abstraction layer to ensure database/Prisma can be plugged in later without modifying business services.
 */
export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findBySupabaseAuthId(authId: string): Promise<User | null>;
  findMany(query: ListUsersQueryDto): Promise<PaginatedResult<User>>;
  create(user: Omit<User, 'createdAt' | 'updatedAt' | 'lastActiveAt'>): Promise<User>;
  update(id: string, updates: Partial<Omit<User, 'id' | 'createdAt' | 'updatedAt'>>): Promise<User | null>;
  delete(id: string): Promise<boolean>;
  count(): Promise<number>;
}

