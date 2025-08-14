-- Create an enum for user roles to ensure data consistency.
CREATE TYPE user_role AS ENUM ('Client', 'Student', 'Tutor', 'Professional', 'Employer', 'Admin');

-- Create the main 'profiles' table to store user data.
-- This table is linked one-to-one with the 'auth.users' table provided by Supabase Auth.
CREATE TABLE public.profiles (
    id uuid NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    updated_at timestamp with time zone,
    username text UNIQUE,
    full_name text,
    avatar_url text,
    website text,
    user_type user_role NOT NULL DEFAULT 'Client'::user_role,
    glohsen_score integer DEFAULT 0,
    upline_user_id uuid REFERENCES public.profiles(id)
);

-- Add comments to clarify the purpose of columns.
COMMENT ON TABLE public.profiles IS 'Profile data for each user, extending auth.users.';
COMMENT ON COLUMN public.profiles.id IS 'Links to auth.users.id.';
COMMENT ON COLUMN public.profiles.upline_user_id IS 'The user who referred this user for the MLM system.';

-- Create a table for courses created by Tutors.
CREATE TABLE public.courses (
    id bigserial PRIMARY KEY,
    tutor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title text NOT NULL,
    description text,
    is_fun boolean DEFAULT false,
    is_easy boolean DEFAULT false,
    is_individualized boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.courses IS 'Courses created by tutors, based on the GLOSTEN standard.';

-- Create a table to store sessions for multiplayer games.
CREATE TABLE public.game_sessions (
    id bigserial PRIMARY KEY,
    game_name text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.game_sessions IS 'Represents a single session of a multiplayer game.';

-- Create a linking table for participants in each game session.
CREATE TABLE public.game_participants (
    session_id bigint NOT NULL REFERENCES public.game_sessions(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    score integer DEFAULT 0,
    PRIMARY KEY (session_id, user_id)
);

COMMENT ON TABLE public.game_participants IS 'Tracks which users participated in which game session and their scores.';

-- Create a table for user-submitted feedback.
CREATE TABLE public.feedback (
    id bigserial PRIMARY KEY,
    submitter_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL, -- Allow anonymous feedback
    category text NOT NULL,
    content text NOT NULL,
    rating integer CHECK (rating >= 1 AND rating <= 5),
    image_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

COMMENT ON TABLE public.feedback IS 'Stores feedback submitted by users about various aspects of the platform.';

-- Set up Storage security policies for user avatars.
-- Users can upload their own avatar.
CREATE POLICY "Avatar images are publicly accessible." ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Anyone can upload an avatar." ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'avatars');
CREATE POLICY "Anyone can update their own avatar." ON storage.objects FOR UPDATE USING (auth.uid() = owner) WITH CHECK (bucket_id = 'avatars');
CREATE POLICY "Anyone can delete their own avatar." ON storage.objects FOR DELETE USING (auth.uid() = owner);
