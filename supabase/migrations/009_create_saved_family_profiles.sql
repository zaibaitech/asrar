-- =====================================================
-- ASRĀR - SAVED FAMILY PROFILES (Sprint 1)
-- =====================================================
-- Lets a signed-in user save profiles (self, mother, spouse, ...) so they
-- do not retype names for every calculation. Anonymous visitors keep
-- calculating locally; nothing here is ever needed to calculate.
--
-- Security model:
-- - RLS on both tables. A user can only see / change their own rows.
-- - No anon access at all.
-- - Plus status lives in its own table, user_entitlements, which users can
--   READ (their own row) but never write: there is no INSERT / UPDATE /
--   DELETE policy and those privileges are revoked from anon and
--   authenticated. Only the service role (Stripe webhook, Sprint 2) or the
--   SQL editor can set it. A profiles.is_plus column was NOT used because
--   the existing "Users can update own profile" policy lets a user update
--   every column of their own profiles row, which would let them grant
--   themselves Plus.
-- - The saved-profile limit (1 free, 10 Plus) is enforced in the database
--   by a BEFORE INSERT trigger, so a modified client cannot exceed it.
--
-- Apply manually (Mario). Not applied by CI.
-- =====================================================

-- -----------------------------------------------------
-- 1. Entitlements (read-only for users)
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_entitlements (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan text NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'plus')),
  plus_expires_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.user_entitlements IS
  'Paid plan per user. Written only by the service role (billing). Users can read their own row.';

ALTER TABLE public.user_entitlements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own entitlements" ON public.user_entitlements;
CREATE POLICY "Users can view own entitlements"
ON public.user_entitlements
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

REVOKE ALL ON public.user_entitlements FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.user_entitlements FROM authenticated;
GRANT SELECT ON public.user_entitlements TO authenticated;

DROP TRIGGER IF EXISTS set_updated_at ON public.user_entitlements;
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.user_entitlements
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- is_plus(uid): true while the user has an active Plus plan.
-- SECURITY DEFINER so the limit trigger can read entitlements; it only
-- returns a boolean and takes no other action.
CREATE OR REPLACE FUNCTION public.is_plus(uid uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_entitlements e
    WHERE e.user_id = uid
      AND e.plan = 'plus'
      AND (e.plus_expires_at IS NULL OR e.plus_expires_at > now())
  );
$$;

-- Not callable from the client (it would answer for any uid). The app reads
-- the signed-in user's own row from user_entitlements through RLS instead;
-- the limit trigger below calls is_plus as its SECURITY DEFINER owner.
REVOKE ALL ON FUNCTION public.is_plus(uuid) FROM PUBLIC, anon, authenticated;

-- -----------------------------------------------------
-- 2. Saved family profiles
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS public.saved_family_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 60),
  person_name text CHECK (person_name IS NULL OR char_length(person_name) <= 120),
  mother_name text CHECK (mother_name IS NULL OR char_length(mother_name) <= 120),
  date_of_birth date,
  relationship text CHECK (
    relationship IS NULL OR relationship IN ('self', 'mother', 'father', 'spouse', 'child', 'sibling', 'relative', 'friend', 'other')
  ),
  consent_given_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.saved_family_profiles IS
  'Profiles a user chose to save (explicit consent). Owner-only via RLS. Deleted with the account.';

CREATE INDEX IF NOT EXISTS saved_family_profiles_user_id_idx
  ON public.saved_family_profiles (user_id);

ALTER TABLE public.saved_family_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own saved profiles" ON public.saved_family_profiles;
CREATE POLICY "Users can view own saved profiles"
ON public.saved_family_profiles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can create own saved profiles" ON public.saved_family_profiles;
CREATE POLICY "Users can create own saved profiles"
ON public.saved_family_profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own saved profiles" ON public.saved_family_profiles;
CREATE POLICY "Users can update own saved profiles"
ON public.saved_family_profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own saved profiles" ON public.saved_family_profiles;
CREATE POLICY "Users can delete own saved profiles"
ON public.saved_family_profiles
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

REVOKE ALL ON public.saved_family_profiles FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_family_profiles TO authenticated;
-- Supabase's default privileges also give authenticated TRUNCATE, which ignores RLS.
REVOKE TRUNCATE ON public.saved_family_profiles FROM authenticated;

DROP TRIGGER IF EXISTS set_updated_at ON public.saved_family_profiles;
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.saved_family_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- -----------------------------------------------------
-- 3. Limit: 1 saved profile (free), 10 (Plus)
-- -----------------------------------------------------
-- The error message 'saved_profile_limit_reached' is matched by the client
-- (src/lib/savedProfiles.ts) to show the "limit reached" message.
CREATE OR REPLACE FUNCTION public.enforce_saved_profile_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_count integer;
  max_allowed integer;
BEGIN
  -- Serialize concurrent inserts for the same user so two parallel
  -- requests cannot both pass the count check.
  PERFORM pg_advisory_xact_lock(hashtext('saved_family_profiles:' || NEW.user_id::text));

  max_allowed := CASE WHEN public.is_plus(NEW.user_id) THEN 10 ELSE 1 END;

  SELECT count(*) INTO current_count
  FROM public.saved_family_profiles
  WHERE user_id = NEW.user_id;

  IF current_count >= max_allowed THEN
    RAISE EXCEPTION 'saved_profile_limit_reached'
      USING ERRCODE = 'P0001',
            HINT = format('Limit is %s saved profile(s) for this plan.', max_allowed);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_saved_profile_limit ON public.saved_family_profiles;
CREATE TRIGGER enforce_saved_profile_limit
  BEFORE INSERT ON public.saved_family_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_saved_profile_limit();

-- A row may not be moved to another user (belt and braces next to RLS).
CREATE OR REPLACE FUNCTION public.prevent_saved_profile_owner_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'saved_profile_owner_immutable' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_saved_profile_owner_change ON public.saved_family_profiles;
CREATE TRIGGER prevent_saved_profile_owner_change
  BEFORE UPDATE ON public.saved_family_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_saved_profile_owner_change();
