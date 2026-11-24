-- Seed initial administrative user into Supabase auth and internal public.users
-- Uses pgcrypto crypt() with blowfish for bcrypt password hashing

DO $$
DECLARE
  v_auth_user_id uuid := '00000000-0000-0000-0000-000000000001'::uuid;
  v_mentor_auth_id uuid := '00000000-0000-0000-0000-000000000002'::uuid;
  v_dev_auth_id uuid := '00000000-0000-0000-0000-000000000003'::uuid;
  v_internal_admin_id uuid := '10000000-0000-0000-0000-000000000001'::uuid;
  v_internal_mentor_id uuid := '10000000-0000-0000-0000-000000000002'::uuid;
  v_internal_dev_id uuid := '10000000-0000-0000-0000-000000000003'::uuid;
  v_encrypted_pw text := crypt('Admin@123456', gen_salt('bf'));
BEGIN
  -- 1. Insert into auth.users (Supabase Auth Credentials)
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'admin@collaborators.org') THEN
    INSERT INTO auth.users (
      id, instance_id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
    ) VALUES (
      v_auth_user_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'admin@collaborators.org', v_encrypted_pw,
      now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Platform Administrator"}', now(), now()
    );
  END IF;

  -- 2. Insert into public.users (Internal Application Identity)
  IF NOT EXISTS (SELECT 1 FROM public.users WHERE email = 'admin@collaborators.org') THEN
    INSERT INTO public.users (
      id, auth_user_id, email, full_name, role, account_status, membership_status, created_at, updated_at
    ) VALUES (
      v_internal_admin_id, v_auth_user_id, 'admin@collaborators.org', 'Platform Administrator',
      'ADMIN', 'ACTIVE', NULL, now(), now()
    );

    INSERT INTO public.user_profiles (user_id, bio, department, created_at, updated_at)
    VALUES (v_internal_admin_id, 'Lead System Administrator & Platform Governance', 'Executive Governance', now(), now());
  END IF;

  -- 3. Insert Mentor Account
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'mentor@collaborators.org') THEN
    INSERT INTO auth.users (
      id, instance_id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
    ) VALUES (
      v_mentor_auth_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'mentor@collaborators.org', crypt('Mentor@123456', gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Elena Rostova (Mentor)"}', now(), now()
    );

    INSERT INTO public.users (
      id, auth_user_id, email, full_name, role, account_status, membership_status, created_at, updated_at
    ) VALUES (
      v_internal_mentor_id, v_mentor_auth_id, 'mentor@collaborators.org', 'Elena Rostova',
      'MENTOR', 'ACTIVE', NULL, now(), now()
    );

    INSERT INTO public.user_profiles (user_id, bio, department, created_at, updated_at)
    VALUES (v_internal_mentor_id, 'Senior Technical Mentor & Software Architect', 'Engineering Mentorship', now(), now());
  END IF;

  -- 4. Insert Developer Account
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'developer@collaborators.org') THEN
    INSERT INTO auth.users (
      id, instance_id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at
    ) VALUES (
      v_dev_auth_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
      'developer@collaborators.org', crypt('Developer@123456', gen_salt('bf')),
      now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Marcus Brody (Developer)"}', now(), now()
    );

    INSERT INTO public.users (
      id, auth_user_id, developer_code, email, full_name, role, account_status, membership_status, joined_at, created_at, updated_at
    ) VALUES (
      v_internal_dev_id, v_dev_auth_id, 'DEV-2026-001', 'developer@collaborators.org', 'Marcus Brody',
      'DEVELOPER', 'ACTIVE', 'ACTIVE', now(), now(), now()
    );

    INSERT INTO public.user_profiles (user_id, bio, department, created_at, updated_at)
    VALUES (v_internal_dev_id, 'Fullstack Contributor & Software Engineer', 'Product Engineering', now(), now());
  END IF;

END $$;
