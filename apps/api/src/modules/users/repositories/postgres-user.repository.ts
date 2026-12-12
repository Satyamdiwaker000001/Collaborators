import { prisma } from '../../../infrastructure/database/prisma.service.js';
import { defaultCacheService } from '../../../infrastructure/cache/cache.service.js';
import { CacheKeys } from '../../../infrastructure/cache/cache.keys.js';
import type { IUserRepository, PaginatedResult } from './user-repository.interface.js';
import type { User } from '../domain/user.types.js';
import type { ListUsersQueryDto } from '../dto/user.schemas.js';
import { Roles, type Role } from '../../../common/auth/roles.js';

export class PostgresUserRepository implements IUserRepository {
  private mapPrismaUserToDomain(u: any): User {
    return {
      id: u.id,
      supabaseAuthId: u.auth_user_id,
      email: u.email,
      firstName: u.full_name?.split(' ')[0] || u.full_name,
      lastName: u.full_name?.split(' ').slice(1).join(' ') || '',
      displayName: u.full_name,
      phone: u.phone || null,
      profileImageRef: u.avatar_path || null,
      bio: u.user_profiles?.bio || null,
      role: u.role as Role,
      accountStatus: u.account_status,
      joiningDate: u.joined_at || u.created_at,
      createdAt: u.created_at,
      updatedAt: u.updated_at,
      lastActiveAt: u.updated_at,
    };
  }

  async findById(id: string): Promise<User | null> {
    const cached = await defaultCacheService.get<User>(CacheKeys.user(id));
    if (cached) return cached;

    const u = await prisma.public_users.findUnique({
      where: { id },
      include: { user_profiles: true },
    });

    if (!u) return null;
    const user = this.mapPrismaUserToDomain(u);
    await defaultCacheService.set(CacheKeys.user(id), user, 300);
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    const normalized = email.toLowerCase().trim();
    const u = await prisma.public_users.findFirst({
      where: {
        email: {
          equals: normalized,
          mode: 'insensitive',
        },
      },
      include: { user_profiles: true },
    });

    if (!u) return null;
    return this.mapPrismaUserToDomain(u);
  }

  async findBySupabaseAuthId(authId: string): Promise<User | null> {
    const u = await prisma.public_users.findUnique({
      where: { auth_user_id: authId },
      include: { user_profiles: true },
    });

    if (!u) return null;
    return this.mapPrismaUserToDomain(u);
  }

  async findMany(query: ListUsersQueryDto): Promise<PaginatedResult<User>> {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (query.role) where.role = query.role;
    if (query.status) where.account_status = query.status === 'DEACTIVATED' ? 'INACTIVE' : query.status;
    if (query.search) {
      where.OR = [
        { full_name: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.public_users.count({ where }),
      prisma.public_users.findMany({
        where,
        include: { user_profiles: true },
        skip,
        take: limit,
        orderBy: { created_at: query.sortOrder || 'desc' },
      }),
    ]);

    return {
      data: items.map((i) => this.mapPrismaUserToDomain(i)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async count(): Promise<number> {
    return prisma.public_users.count();
  }

  async create(user: Omit<User, 'createdAt' | 'updatedAt' | 'lastActiveAt'>): Promise<User> {
    const created = await prisma.public_users.create({
      data: {
        id: user.id,
        auth_user_id: user.supabaseAuthId || crypto.randomUUID(),
        email: user.email.toLowerCase().trim(),
        full_name: user.displayName || `${user.firstName} ${user.lastName}`.trim(),
        role: user.role as any,
        account_status: user.accountStatus as any,
        phone: user.phone,
        avatar_path: user.profileImageRef,
        joined_at: user.joiningDate ? new Date(user.joiningDate) : new Date(),
      },
      include: { user_profiles: true },
    });

    return this.mapPrismaUserToDomain(created);
  }

  async update(id: string, updates: Partial<User>): Promise<User | null> {
    const data: any = {};
    if (updates.email) data.email = updates.email.toLowerCase().trim();
    if (updates.displayName) data.full_name = updates.displayName;
    if (updates.role) data.role = updates.role;
    if (updates.accountStatus) data.account_status = updates.accountStatus;
    if (updates.phone !== undefined) data.phone = updates.phone;
    if (updates.profileImageRef !== undefined) data.avatar_path = updates.profileImageRef;

    const updated = await prisma.public_users.update({
      where: { id },
      data,
      include: { user_profiles: true },
    });

    await defaultCacheService.delete(CacheKeys.user(id));
    return this.mapPrismaUserToDomain(updated);
  }

  async delete(id: string): Promise<boolean> {
    await prisma.public_users.delete({ where: { id } });
    await defaultCacheService.delete(CacheKeys.user(id));
    return true;
  }
}

export const postgresUserRepository = new PostgresUserRepository();
