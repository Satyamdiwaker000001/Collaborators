import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),

  PORT: z.coerce
    .number()
    .int()
    .min(1)
    .max(65535)
    .default(4000),

  CORS_ORIGIN: z
    .string()
    .default('http://localhost:5173'),

  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),

  ORGANIZATION_EMAIL_DOMAIN: z
    .string()
    .optional(),

  // Supabase Auth credentials (optional in dev/test, validated when present)
  SUPABASE_URL: z
    .string()
    .url()
    .optional(),

  SUPABASE_ANON_KEY: z
    .string()
    .optional(),

  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .optional(),

  SUPABASE_JWT_SECRET: z
    .string()
    .optional(),

  // PostgreSQL / Database connections
  DATABASE_URL: z
    .string()
    .optional(),

  DIRECT_URL: z
    .string()
    .optional(),

  STORAGE_ENCRYPTION_KEY: z
    .string()
    .min(32)
    .optional(),

  // WebRTC STUN / TURN credentials
  STUN_SERVER_URL: z
    .string()
    .optional(),

  TURN_SERVER_URL: z
    .string()
    .optional(),

  TURN_SERVER_USERNAME: z
    .string()
    .optional(),

  TURN_SERVER_CREDENTIAL: z
    .string()
    .optional(),

  // Upstash Redis REST (optional — falls back to in-memory cache/sessions when unset)
  UPSTASH_REDIS_REST_URL: z
    .string()
    .url()
    .optional(),

  UPSTASH_REDIS_REST_TOKEN: z
    .string()
    .min(1)
    .optional(),

  // Resend Email API (optional — logs & skips sending when unset)
  RESEND_API_KEY: z
    .string()
    .min(1)
    .optional(),

  EMAIL_FROM: z
    .string()
    .min(3)
    .default('Collaborators <onboarding@resend.dev>'),

  APP_PUBLIC_URL: z
    .string()
    .url()
    .optional(),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('Invalid environment configuration:');
  console.error(parsedEnv.error.issues);
  process.exit(1);
}

export const env = parsedEnv.data;
