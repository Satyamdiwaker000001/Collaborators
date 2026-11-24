import type { User } from '../domain/user.types.js';
import type { ListUsersQueryDto } from '../dto/user.schemas.js';
import type { IUserRepository, PaginatedResult } from './user-repository.interface.js';
import { SEEDED_ACCOUNTS } from '../domain/seeded-users.js';

/**
 * In-memory implementation of IUserRepository.
 * Strictly used as a temporary development and testing adapter before Supabase/PostgreSQL/Prisma integration.
 */
export class InMemoryUserRepository implements IUserRepository {
  private users: Map<string, User> = new Map();
  private passwordHashes: Map<string, string> = new Map(); // email -> hash

  constructor(initialUsers: User[] = [], seedDefaults = false) {
    if (seedDefaults && initialUsers.length === 0) {
      for (const account of SEEDED_ACCOUNTS) {
        this.users.set(account.user.id, { ...account.user });
        this.passwordHashes.set(account.user.email.toLowerCase(), account.passwordHash);
      }
    } else {
      for (const user of initialUsers) {
        this.users.set(user.id, { ...user });
      }
    }
  }

  public seedDefaultAccounts(): void {
    for (const account of SEEDED_ACCOUNTS) {
      this.users.set(account.user.id, { ...account.user });
      this.passwordHashes.set(account.user.email.toLowerCase(), account.passwordHash);
    }
  }

  public setPasswordHash(email: string, hash: string): void {
    this.passwordHashes.set(email.toLowerCase().trim(), hash);
  }

  public getPasswordHash(email: string): string | null {
    return this.passwordHashes.get(email.toLowerCase().trim()) ?? null;
  }

  public async findById(id: string): Promise<User | null> {
    const user = this.users.get(id);
    return user ? { ...user } : null;
  }

  public async findByEmail(email: string): Promise<User | null> {
    const normalized = email.toLowerCase().trim();
    for (const user of this.users.values()) {
      if (user.email.toLowerCase() === normalized) {
        return { ...user };
      }
    }
    return null;
  }

  public async findBySupabaseAuthId(authId: string): Promise<User | null> {
    const trimmed = authId.trim();
    for (const user of this.users.values()) {
      if (user.supabaseAuthId && user.supabaseAuthId === trimmed) {
        return { ...user };
      }
    }
    return null;
  }

  public async findMany(query: ListUsersQueryDto): Promise<PaginatedResult<User>> {
    let result = Array.from(this.users.values());

    // Search filter
    if (query.search) {
      const search = query.search.toLowerCase();
      result = result.filter(
        (u) =>
          u.email.toLowerCase().includes(search) ||
          u.firstName.toLowerCase().includes(search) ||
          (u.lastName && u.lastName.toLowerCase().includes(search)) ||
          (u.displayName && u.displayName.toLowerCase().includes(search)),
      );
    }

    // Role filter
    if (query.role) {
      result = result.filter((u) => u.role === query.role);
    }

    // Status filter
    if (query.status) {
      result = result.filter((u) => u.accountStatus === query.status);
    }

    // Sorting
    const sortBy = query.sortBy;
    const sortOrder = query.sortOrder;

    result.sort((a, b) => {
      let valA: unknown = a[sortBy];
      let valB: unknown = b[sortBy];

      if (valA instanceof Date) valA = valA.getTime();
      if (valB instanceof Date) valB = valB.getTime();

      if (typeof valA === 'string' && typeof valB === 'string') {
        const cmp = valA.localeCompare(valB);
        return sortOrder === 'asc' ? cmp : -cmp;
      }

      if ((valA as number) < (valB as number)) return sortOrder === 'asc' ? -1 : 1;
      if ((valA as number) > (valB as number)) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    const total = result.length;
    const page = query.page;
    const limit = query.limit;
    const totalPages = Math.ceil(total / limit) || 1;

    const startIndex = (page - 1) * limit;
    const paginatedItems = result.slice(startIndex, startIndex + limit).map((u) => ({ ...u }));

    return {
      data: paginatedItems,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    };
  }

  public async create(
    userData: Omit<User, 'createdAt' | 'updatedAt' | 'lastActiveAt'>,
  ): Promise<User> {
    const now = new Date();
    const newUser: User = {
      ...userData,
      createdAt: now,
      updatedAt: now,
      lastActiveAt: null,
    };
    this.users.set(newUser.id, { ...newUser });
    return { ...newUser };
  }

  public async update(
    id: string,
    updates: Partial<Omit<User, 'id' | 'createdAt' | 'updatedAt'>>,
  ): Promise<User | null> {
    const existing = this.users.get(id);
    if (!existing) {
      return null;
    }

    const updatedUser: User = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };

    this.users.set(id, { ...updatedUser });
    return { ...updatedUser };
  }

  public async delete(id: string): Promise<boolean> {
    return this.users.delete(id);
  }

  public async count(): Promise<number> {
    return this.users.size;
  }

  public clear(): void {
    this.users.clear();
  }
}

