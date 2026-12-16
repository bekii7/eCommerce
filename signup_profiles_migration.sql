-- Migration: Customer Profiles & Enhanced Sign-Up Fields (with Gender: male / female)
-- Run this in Supabase Dashboard -> SQL Editor -> New query

-- 1. Create onlinesh.profiles table (and add gender column if table already exists)
CREATE TABLE IF NOT EXISTS onlinesh.profiles (
    id uuid NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name text DEFAULT ''::text,
    username text DEFAULT ''::text,
    email text DEFAULT ''::text,
    phone text DEFAULT ''::text,
    gender text DEFAULT ''::text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE onlinesh.profiles
    ADD COLUMN IF NOT EXISTS gender text DEFAULT ''::text;

ALTER TABLE onlinesh.profiles
    DROP CONSTRAINT IF EXISTS profiles_gender_check;

ALTER TABLE onlinesh.profiles
    ADD CONSTRAINT profiles_gender_check
    CHECK (gender IS NULL OR gender IN ('', 'male', 'female'));

-- 2. Enable RLS & Policies on onlinesh.profiles
ALTER TABLE onlinesh.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own profile" ON onlinesh.profiles;
CREATE POLICY "Users can view their own profile" ON onlinesh.profiles
    FOR SELECT TO authenticated USING (id = auth.uid());

DROP POLICY IF EXISTS "Users can update their own profile" ON onlinesh.profiles;
CREATE POLICY "Users can update their own profile" ON onlinesh.profiles
    FOR UPDATE TO authenticated USING (id = auth.uid());

-- 3. Grants for onlinesh.profiles
GRANT ALL ON TABLE onlinesh.profiles TO anon, authenticated, service_role;

-- 4. Update handle_new_user() trigger so new sign-ups populate cart_items, user_roles, and profiles (including gender)
CREATE OR REPLACE FUNCTION onlinesh.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  raw_gender text;
begin
  raw_gender := lower(coalesce(new.raw_user_meta_data->>'gender', ''));
  if raw_gender not in ('male', 'female') then
    raw_gender := '';
  end if;

  -- 1. Create an empty cart for the user
  insert into onlinesh.cart_items (user_id, products)
  values (new.id, array[]::jsonb[])
  on conflict (user_id) do nothing;

  -- 2. Insert default customer role
  insert into onlinesh.user_roles (id, role)
  values (new.id, 'customer'::public.role)
  on conflict (id) do nothing;

  -- 3. Insert user profile details from sign-up metadata
  insert into onlinesh.profiles (id, full_name, username, email, phone, gender)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    coalesce(new.raw_user_meta_data->>'username', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    raw_gender
  )
  on conflict (id) do update set
    full_name = excluded.full_name,
    username = excluded.username,
    email = excluded.email,
    phone = excluded.phone,
    gender = excluded.gender,
    updated_at = now();

  return new;
end;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION onlinesh.handle_new_user();

-- 5. Backfill / sync onlinesh.profiles for existing users
INSERT INTO onlinesh.profiles (id, full_name, username, email, phone, gender)
SELECT
  u.id,
  coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', ''),
  coalesce(u.raw_user_meta_data->>'username', ''),
  coalesce(u.email, ''),
  coalesce(u.raw_user_meta_data->>'phone', ''),
  case
    when lower(coalesce(u.raw_user_meta_data->>'gender', '')) in ('male', 'female')
      then lower(u.raw_user_meta_data->>'gender')
    else ''
  end
FROM auth.users u
ON CONFLICT (id) DO UPDATE SET
  gender = case
    when excluded.gender in ('male', 'female') then excluded.gender
    else onlinesh.profiles.gender
  end;
