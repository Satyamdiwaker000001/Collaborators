import { prisma } from '../../../infrastructure/database/prisma.service.js';
import { defaultCacheService } from '../../../infrastructure/cache/cache.service.js';
import { CacheKeys } from '../../../infrastructure/cache/cache.keys.js';
import { SupabaseAdminAuthAdapter } from '../../../common/auth/supabase-admin.adapter.js';
import { AppError } from '../../../utils/app-error.js';
import type { IUserRepository, PaginatedResult } from './user-repository.interface.js';
import type { User } from '../domain/user.types.js';
import type { ListUsersQueryDto } from '../dto/user.schemas.js';
import { type Role } from '../../../common/auth/roles.js';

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
      githubUrl: u.user_profiles?.github_url || null,
      linkedinUrl: u.user_profiles?.linkedin_url || null,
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

  private normalizeDbAccountStatus(status: string): 'ACTIVE' | 'SUSPENDED' | 'INACTIVE' {
    if (status === 'SUSPENDED') return 'SUSPENDED';
    if (status === 'INACTIVE' || status === 'DEACTIVATED') return 'INACTIVE';
    return 'ACTIVE';
  }

  async create(user: Omit<User, 'createdAt' | 'updatedAt' | 'lastActiveAt'>): Promise<User> {
    const normalizedEmail = user.email.toLowerCase().trim();
    const fullName = (user.displayName || `${user.firstName} ${user.lastName ?? ''}`).trim();

    let joinedAt = new Date();
    if (user.joiningDate) {
      const parsedDate = new Date(user.joiningDate);
      if (Number.isNaN(parsedDate.getTime())) {
        throw new AppError(400, 'Invalid joining date');
      }
      joinedAt = parsedDate;
    }

    let authUserId = user.supabaseAuthId;
    let newlyCreatedAuthId: string | null = null;
    const supabaseAdmin = new SupabaseAdminAuthAdapter();

    if (!authUserId) {
      const existingAuth = await prisma.auth_users.findFirst({
        where: {
          email: {
            equals: normalizedEmail,
            mode: 'insensitive',
          },
        },
        select: { id: true },
      });

      if (existingAuth) {
        const linked = await prisma.public_users.findUnique({
          where: { auth_user_id: existingAuth.id },
          select: { id: true },
        });
        if (linked) {
          throw new AppError(409, `User with email ${normalizedEmail} already exists`);
        }
        authUserId = existingAuth.id;
      } else {
        const createdAuth = await supabaseAdmin.createUser({
          email: normalizedEmail,
          emailConfirm: true,
          userMetadata: { full_name: fullName, role: user.role },
        });
        authUserId = createdAuth.id;
        newlyCreatedAuthId = createdAuth.id;
      }
    }

    try {
      const created = await prisma.public_users.create({
        data: {
          id: user.id,
          auth_user_id: authUserId,
          email: normalizedEmail,
          full_name: fullName,
          role: user.role as any,
          account_status: this.normalizeDbAccountStatus(user.accountStatus),
          membership_status: user.role === 'DEVELOPER' ? 'ACTIVE' : null,
          phone: user.phone,
          avatar_path: user.profileImageRef,
          joined_at: joinedAt,
        },
        include: { user_profiles: true },
      });

      return this.mapPrismaUserToDomain(created);
    } catch (error: any) {
      if (newlyCreatedAuthId) {
        await supabaseAdmin.deleteUser(newlyCreatedAuthId).catch(() => {});
      }

      if (error?.code === 'P2002') {
        throw new AppError(409, `User with email ${normalizedEmail} already exists`);
      }
      if (error?.code === 'P2003') {
        throw new AppError(400, 'Invalid linked account reference');
      }
      throw error;
    }
  }

  async update(id: string, updates: Partial<User>): Promise<User | null> {
    const data: any = {};
    if (updates.email) data.email = updates.email.toLowerCase().trim();
    if (updates.displayName) data.full_name = updates.displayName;
    if (updates.role) {
      data.role = updates.role;
      data.membership_status = updates.role === 'DEVELOPER' ? 'ACTIVE' : null;
    }
    if (updates.accountStatus) data.account_status = this.normalizeDbAccountStatus(updates.accountStatus);
    if (updates.phone !== undefined) data.phone = updates.phone;
    if (updates.profileImageRef !== undefined) data.avatar_path = updates.profileImageRef;

    const profileUpdates: { bio?: string | null; github_url?: string | null; linkedin_url?: string | null } = {};
    if (updates.bio !== undefined) profileUpdates.bio = updates.bio;
    if (updates.githubUrl !== undefined) profileUpdates.github_url = updates.githubUrl;
    if (updates.linkedinUrl !== undefined) profileUpdates.linkedin_url = updates.linkedinUrl;

    if (Object.keys(profileUpdates).length > 0) {
      data.user_profiles = {
        upsert: {
          create: {
            bio: profileUpdates.bio ?? null,
            github_url: profileUpdates.github_url ?? null,
            linkedin_url: profileUpdates.linkedin_url ?? null,
          },
          update: profileUpdates,
        },
      };
    }

    const updated = await prisma.public_users.update({
      where: { id },
      data,
      include: { user_profiles: true },
    });

    await defaultCacheService.delete(CacheKeys.user(id));
    return this.mapPrismaUserToDomain(updated);
  }

  async delete(id: string): Promise<boolean> {
    await prisma.$transaction([
      prisma.user_profiles.deleteMany({ where: { user_id: id } }),
      prisma.user_role_history.deleteMany({ where: { user_id: id } }),
      prisma.notifications.deleteMany({ where: { recipient_user_id: id } }),
      prisma.public_users.delete({ where: { id } }),
    ]);
    await defaultCacheService.delete(CacheKeys.user(id));
    return true;
  }
}

export const postgresUserRepository = new PostgresUserRepository();
