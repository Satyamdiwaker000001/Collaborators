import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppError } from '../../utils/app-error.js';

export interface CreateAuthUserOptions {
  email: string;
  password?: string | undefined;
  emailConfirm?: boolean | undefined;
  userMetadata?: Record<string, unknown> | undefined;
  appMetadata?: Record<string, unknown> | undefined;
}

export interface SupabaseAuthUser {
  id: string; // Supabase Auth UUID
  email: string;
  emailConfirmedAt?: string | null | undefined;
  createdAt?: string | undefined;
  userMetadata?: Record<string, unknown> | undefined;
  appMetadata?: Record<string, unknown> | undefined;
}

export interface ISupabaseAdminAuthAdapter {
  createUser(options: CreateAuthUserOptions): Promise<SupabaseAuthUser>;
  getUserById(id: string): Promise<SupabaseAuthUser | null>;
  getUserByEmail(email: string): Promise<SupabaseAuthUser | null>;
  inviteUserByEmail(email: string, options?: { data?: Record<string, unknown> | undefined }): Promise<SupabaseAuthUser>;
  deleteUser(id: string): Promise<boolean>;
  updateUserPassword(id: string, password: string): Promise<boolean>;
  generatePasswordRecoveryLink(email: string): Promise<string>;
}

export interface SupabaseAdminAuthAdapterConfig {
  supabaseUrl?: string | null | undefined;
  supabaseServiceRoleKey?: string | null | undefined;
}

/**
 * Production-ready Supabase Admin Auth adapter wrapping the official @supabase/supabase-js client.
 * Uses SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY exclusively on the server side.
 * Never logs secrets or returns raw credentials.
 */
export class SupabaseAdminAuthAdapter implements ISupabaseAdminAuthAdapter {
  private readonly client: SupabaseClient | null = null;
  private readonly isConfigured: boolean;

  constructor(config?: SupabaseAdminAuthAdapterConfig) {
    const url = config?.supabaseUrl ?? (process.env.SUPABASE_URL?.trim() || null);
    const serviceRoleKey = config?.supabaseServiceRoleKey ?? (process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || null);

    if (url && serviceRoleKey) {
      try {
        this.client = createClient(url, serviceRoleKey, {
          auth: {
            autoRefreshToken: false,
            persistSession: false,
          },
        });
        this.isConfigured = true;
      } catch (err: any) {
        this.isConfigured = false;
      }
    } else {
      this.isConfigured = false;
    }
  }

  private assertConfigured(): SupabaseClient {
    if (!this.client || !this.isConfigured) {
      throw new AppError(
        500,
        'Supabase Admin Auth is not configured on the server. SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY required.',
      );
    }
    return this.client;
  }

  public async createUser(options: CreateAuthUserOptions): Promise<SupabaseAuthUser> {
    const supabase = this.assertConfigured();

    const createParams: any = {
      email: options.email.toLowerCase().trim(),
      email_confirm: options.emailConfirm ?? true,
    };
    if (options.password !== undefined) {
      createParams.password = options.password;
    }
    if (options.userMetadata !== undefined) {
      createParams.user_metadata = options.userMetadata;
    }
    if (options.appMetadata !== undefined) {
      createParams.app_metadata = options.appMetadata;
    }

    const { data, error } = await supabase.auth.admin.createUser(createParams);

    if (error || !data.user) {
      throw new AppError(
        error?.status || 400,
        `Supabase Auth user creation failed: ${error?.message || 'Unknown error'}`,
      );
    }

    return {
      id: data.user.id,
      email: data.user.email || options.email,
      emailConfirmedAt: data.user.email_confirmed_at ?? null,
      createdAt: data.user.created_at,
      userMetadata: data.user.user_metadata,
      appMetadata: data.user.app_metadata,
    };
  }

  public async getUserById(id: string): Promise<SupabaseAuthUser | null> {
    const supabase = this.assertConfigured();

    const { data, error } = await supabase.auth.admin.getUserById(id.trim());
    if (error || !data.user) {
      return null;
    }

    return {
      id: data.user.id,
      email: data.user.email || '',
      emailConfirmedAt: data.user.email_confirmed_at ?? null,
      createdAt: data.user.created_at,
      userMetadata: data.user.user_metadata,
      appMetadata: data.user.app_metadata,
    };
  }

  public async getUserByEmail(email: string): Promise<SupabaseAuthUser | null> {
    const supabase = this.assertConfigured();
    const normalized = email.toLowerCase().trim();

    // List users by pagination to find match
    const { data, error } = await supabase.auth.admin.listUsers({
      page: 1,
      perPage: 50,
    });

    if (error || !data.users) {
      return null;
    }

    const matched = data.users.find((u) => u.email?.toLowerCase().trim() === normalized);
    if (!matched) return null;

    return {
      id: matched.id,
      email: matched.email || normalized,
      emailConfirmedAt: matched.email_confirmed_at ?? null,
      createdAt: matched.created_at,
      userMetadata: matched.user_metadata,
      appMetadata: matched.app_metadata,
    };
  }

  public async inviteUserByEmail(
    email: string,
    options?: { data?: Record<string, unknown> | undefined },
  ): Promise<SupabaseAuthUser> {
    const supabase = this.assertConfigured();

    const inviteParams: any = {};
    if (options?.data !== undefined) {
      inviteParams.data = options.data;
    }

    const { data, error } = await supabase.auth.admin.inviteUserByEmail(email.toLowerCase().trim(), inviteParams);

    if (error || !data.user) {
      throw new AppError(
        error?.status || 400,
        `Supabase Auth invitation failed: ${error?.message || 'Unknown error'}`,
      );
    }

    return {
      id: data.user.id,
      email: data.user.email || email,
      emailConfirmedAt: data.user.email_confirmed_at ?? null,
      createdAt: data.user.created_at,
      userMetadata: data.user.user_metadata,
      appMetadata: data.user.app_metadata,
    };
  }

  public async deleteUser(id: string): Promise<boolean> {
    const supabase = this.assertConfigured();

    const { error } = await supabase.auth.admin.deleteUser(id.trim());
    if (error) {
      return false;
    }
    return true;
  }

  public async updateUserPassword(id: string, password: string): Promise<boolean> {
    const supabase = this.assertConfigured();

    const { error } = await supabase.auth.admin.updateUserById(id.trim(), {
      password,
    });

    if (error) {
      throw new AppError(
        error.status || 400,
        `Password update failed: ${error.message || 'Unknown error'}`,
      );
    }

    return true;
  }

  public async generatePasswordRecoveryLink(email: string): Promise<string> {
    const supabase = this.assertConfigured();

    const { data, error } = await supabase.auth.admin.generateLink({
      type: 'recovery',
      email: email.toLowerCase().trim(),
    });

    if (error || !data.properties?.action_link) {
      throw new AppError(
        error?.status || 400,
        `Failed to generate password recovery link: ${error?.message || 'Unknown error'}`,
      );
    }

    return data.properties.action_link;
  }
}

/**
 * Fake/In-memory adapter for testing and offline development.
 */
export class FakeSupabaseAdminAuthAdapter implements ISupabaseAdminAuthAdapter {
  private users: Map<string, SupabaseAuthUser> = new Map();
  public shouldFailOnCreate = false;
  public failError: AppError | null = null;
  public deletedUserIds: string[] = [];

  public async createUser(options: CreateAuthUserOptions): Promise<SupabaseAuthUser> {
    if (this.shouldFailOnCreate) {
      throw this.failError || new AppError(500, 'Simulated Supabase Auth user creation error');
    }

    const normalizedEmail = options.email.toLowerCase().trim();
    for (const u of this.users.values()) {
      if (u.email === normalizedEmail) {
        throw new AppError(422, 'User already registered in Supabase Auth');
      }
    }

    const user: SupabaseAuthUser = {
      id: `sb_${Math.random().toString(36).slice(2, 10)}_${Date.now()}`,
      email: normalizedEmail,
      emailConfirmedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      userMetadata: options.userMetadata ?? undefined,
      appMetadata: options.appMetadata ?? undefined,
    };

    this.users.set(user.id, user);
    return user;
  }

  public async getUserById(id: string): Promise<SupabaseAuthUser | null> {
    return this.users.get(id) || null;
  }

  public async getUserByEmail(email: string): Promise<SupabaseAuthUser | null> {
    const normalized = email.toLowerCase().trim();
    for (const u of this.users.values()) {
      if (u.email === normalized) return { ...u };
    }
    return null;
  }

  public async inviteUserByEmail(
    email: string,
    options?: { data?: Record<string, unknown> | undefined },
  ): Promise<SupabaseAuthUser> {
    return this.createUser({
      email,
      userMetadata: options?.data,
    });
  }

  public async deleteUser(id: string): Promise<boolean> {
    this.deletedUserIds.push(id);
    return this.users.delete(id);
  }

  public async updateUserPassword(id: string, _password: string): Promise<boolean> {
    return this.users.has(id);
  }

  public async generatePasswordRecoveryLink(email: string): Promise<string> {
    return `https://fake.supabase.co/auth/v1/verify?type=recovery&email=${encodeURIComponent(email)}&token=fake_link_token`;
  }

  public clear(): void {
    this.users.clear();
    this.deletedUserIds = [];
    this.shouldFailOnCreate = false;
    this.failError = null;
  }
}
