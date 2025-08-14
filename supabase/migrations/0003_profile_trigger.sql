-- This script creates a trigger to automatically create a user profile
-- when a new user signs up via Supabase Auth.

-- -----------------------------------------------------------------------------
-- Function: handle_new_user
-- -----------------------------------------------------------------------------
-- This function is executed by the trigger. It reads metadata from the new
-- auth.users record and inserts a corresponding row into the public.profiles table.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  -- Extract the user_type from the signup metadata, if it exists.
  meta_role text := new.raw_user_meta_data->>'user_type';
BEGIN
  -- Check if a role was provided in the metadata.
  IF meta_role IS NOT NULL THEN
    -- If a role was provided, insert it into the new profile row.
    -- The text from the metadata is cast to the 'user_role' enum type.
    INSERT INTO public.profiles (id, full_name, avatar_url, user_type)
    VALUES (
      new.id,
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'avatar_url',
      meta_role::user_role
    );
  ELSE
    -- If no role was provided, insert a new profile without specifying a user_type.
    -- This will cause the database to apply the default value ('Client').
    INSERT INTO public.profiles (id, full_name, avatar_url)
    VALUES (
      new.id,
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'avatar_url'
    );
  END IF;

  -- Return the new user record
  RETURN new;
END;
$$;

COMMENT ON FUNCTION public.handle_new_user() IS 'Creates a profile for a new user, pulling data from auth metadata.';

-- -----------------------------------------------------------------------------
-- Trigger: on_auth_user_created
-- -----------------------------------------------------------------------------
-- This trigger fires the handle_new_user() function every time a new row is
-- inserted into the auth.users table.
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

COMMENT ON TRIGGER on_auth_user_created ON auth.users IS 'When a user is created, this trigger creates a corresponding profile.';
