-- This script enables Row-Level Security (RLS) and defines access policies for all tables.
-- It ensures that users can only access and modify data they are permitted to.

-- -----------------------------------------------------------------------------
-- Helper Function to check user role
-- -----------------------------------------------------------------------------
-- This function securely retrieves the role of the currently authenticated user.
-- It will be used in other RLS policies to check for permissions (e.g., 'Tutor', 'Admin').
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS user_role
LANGUAGE sql
STABLE
AS $$
  SELECT user_type FROM public.profiles WHERE id = auth.uid();
$$;
COMMENT ON FUNCTION public.get_my_role() IS 'Returns the role of the currently authenticated user.';


-- -----------------------------------------------------------------------------
-- Profiles Table Policies
-- -----------------------------------------------------------------------------
-- 1. Enable RLS for the 'profiles' table.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 2. Policy: Users can view all profiles.
-- This makes profiles public to any authenticated user, which is common for a community platform.
CREATE POLICY "Profiles are viewable by authenticated users."
ON public.profiles FOR SELECT
TO authenticated
USING (true);

-- 3. Policy: Users can only insert their own profile.
-- The user's ID must match the ID from the auth session.
CREATE POLICY "Users can insert their own profile."
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- 4. Policy: Users can only update their own profile.
CREATE POLICY "Users can update their own profile."
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- 5. Policy: Users can delete their own profile.
CREATE POLICY "Users can delete their own profile."
ON public.profiles FOR DELETE
TO authenticated
USING (auth.uid() = id);


-- -----------------------------------------------------------------------------
-- Courses Table Policies
-- -----------------------------------------------------------------------------
-- 1. Enable RLS for the 'courses' table.
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

-- 2. Policy: All authenticated users can view courses.
CREATE POLICY "Courses are viewable by authenticated users."
ON public.courses FOR SELECT
TO authenticated
USING (true);

-- 3. Policy: Only users with the 'Tutor' role can create courses.
CREATE POLICY "Only tutors can create courses."
ON public.courses FOR INSERT
TO authenticated
WITH CHECK (public.get_my_role() = 'Tutor'::user_role);

-- 4. Policy: Tutors can only update their own courses.
CREATE POLICY "Tutors can update their own courses."
ON public.courses FOR UPDATE
TO authenticated
USING (auth.uid() = tutor_id)
WITH CHECK (auth.uid() = tutor_id);

-- 5. Policy: Tutors can only delete their own courses.
CREATE POLICY "Tutors can delete their own courses."
ON public.courses FOR DELETE
TO authenticated
USING (auth.uid() = tutor_id);


-- -----------------------------------------------------------------------------
-- Feedback Table Policies
-- -----------------------------------------------------------------------------
-- 1. Enable RLS for the 'feedback' table.
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- 2. Policy: Users can view their own submitted feedback. Admins can view all.
CREATE POLICY "Users can view their own feedback, Admins view all."
ON public.feedback FOR SELECT
TO authenticated
USING (auth.uid() = submitter_id OR public.get_my_role() = 'Admin'::user_role);

-- 3. Policy: Authenticated users can submit feedback.
CREATE POLICY "Authenticated users can submit feedback."
ON public.feedback FOR INSERT
TO authenticated
WITH CHECK (true); -- No specific check needed beyond being authenticated.

-- 4. Policy: Users can only update or delete their own feedback.
CREATE POLICY "Users can update/delete their own feedback."
ON public.feedback FOR UPDATE
TO authenticated
USING (auth.uid() = submitter_id)
WITH CHECK (auth.uid() = submitter_id);

CREATE POLICY "Users can delete their own feedback."
ON public.feedback FOR DELETE
TO authenticated
USING (auth.uid() = submitter_id);


-- -----------------------------------------------------------------------------
-- Game Sessions & Participants Policies
-- -----------------------------------------------------------------------------
-- 1. Enable RLS for 'game_sessions'.
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;

-- 2. Policy: Authenticated users can view all game sessions.
CREATE POLICY "Game sessions are viewable by authenticated users."
ON public.game_sessions FOR SELECT
TO authenticated
USING (true);

-- 3. Policy: Authenticated users can create game sessions.
-- In a real scenario, this might be restricted to a server role.
CREATE POLICY "Authenticated users can create game sessions."
ON public.game_sessions FOR INSERT
TO authenticated
WITH CHECK (true);

-- 4. Enable RLS for 'game_participants'.
ALTER TABLE public.game_participants ENABLE ROW LEVEL SECURITY;

-- 5. Policy: Authenticated users can view all participants.
CREATE POLICY "Game participants are viewable by authenticated users."
ON public.game_participants FOR SELECT
TO authenticated
USING (true);

-- 6. Policy: Users can insert themselves as a participant.
CREATE POLICY "Users can add themselves to a game."
ON public.game_participants FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- 7. Policy: Users can update or delete their own participant entry.
CREATE POLICY "Users can update/delete their own game participation."
ON public.game_participants FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own game participation."
ON public.game_participants FOR DELETE
TO authenticated
USING (auth.uid() = user_id);
