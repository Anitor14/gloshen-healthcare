-- Migration: Support Multiple User Type Profiles with Consistent UINS ID
-- This migration modifies the database schema to allow users to register for multiple
-- user types with the same email/phone while maintaining consistent UINS ID

-- -----------------------------------------------------------------------------
-- Create user_profiles table to support multiple user types per user
-- -----------------------------------------------------------------------------

-- Create new table for multiple user type profiles
CREATE TABLE IF NOT EXISTS public.user_profiles (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    phone_number TEXT,
    full_name TEXT NOT NULL,
    user_type user_role NOT NULL,
    uin TEXT NOT NULL, -- Consistent across all profiles for same user
    upline_uin TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    is_suspended BOOLEAN DEFAULT FALSE,
    suspended_at TIMESTAMP WITH TIME ZONE,
    suspended_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    
    -- Ensure unique combination of user_id and user_type
    UNIQUE(user_id, user_type),
    
    -- Ensure same email can't have same user_type twice
    UNIQUE(email, user_type)
);

COMMENT ON TABLE public.user_profiles IS 'Multiple user type profiles per user with consistent UIN';
COMMENT ON COLUMN public.user_profiles.uin IS 'Consistent UIN across all user types for same email/phone';
COMMENT ON COLUMN public.user_profiles.is_suspended IS 'Whether this specific user type is suspended';
COMMENT ON COLUMN public.user_profiles.suspended_reason IS 'Reason for suspension (e.g., upgraded to professional)';

-- -----------------------------------------------------------------------------
-- Create registration permissions table
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.registration_permissions (
    id BIGSERIAL PRIMARY KEY,
    from_user_type user_role NOT NULL,
    to_user_type user_role NOT NULL,
    is_allowed BOOLEAN NOT NULL DEFAULT FALSE,
    requires_suspension BOOLEAN DEFAULT FALSE, -- Whether from_user_type should be suspended
    requires_criteria BOOLEAN DEFAULT FALSE, -- Whether special criteria must be met
    criteria_description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    
    UNIQUE(from_user_type, to_user_type)
);

COMMENT ON TABLE public.registration_permissions IS 'Defines which user type transitions are allowed';
COMMENT ON COLUMN public.registration_permissions.requires_suspension IS 'Whether the original user type should be suspended';
COMMENT ON COLUMN public.registration_permissions.requires_criteria IS 'Whether special criteria must be met (e.g., upline UIN for professional)';

-- Insert registration permissions based on the provided table
INSERT INTO public.registration_permissions (from_user_type, to_user_type, is_allowed, requires_suspension, requires_criteria, criteria_description) VALUES
-- Professional transitions
('Professional', 'Tutor', TRUE, FALSE, TRUE, 'Only if not already registered as student, must meet professional criteria'),
('Professional', 'Student', TRUE, TRUE, FALSE, 'Student account will be suspended when professional becomes active'),
('Professional', 'Employer', TRUE, FALSE, FALSE, 'Allowed without restrictions'),
('Professional', 'Client', TRUE, FALSE, TRUE, 'Must meet professional criteria by providing affiliate UIN'),

-- Tutor transitions
('Tutor', 'Professional', TRUE, FALSE, FALSE, 'Allowed without restrictions'),
('Tutor', 'Student', TRUE, FALSE, FALSE, 'Allowed without restrictions'),
('Tutor', 'Employer', TRUE, FALSE, FALSE, 'Allowed without restrictions'),
('Tutor', 'Client', TRUE, FALSE, FALSE, 'Allowed without restrictions'),

-- Student transitions
('Student', 'Professional', FALSE, FALSE, FALSE, 'Not allowed'),
('Student', 'Tutor', TRUE, FALSE, TRUE, 'Only if not already registered as professional'),
('Student', 'Employer', FALSE, FALSE, FALSE, 'Not allowed'),
('Student', 'Client', TRUE, FALSE, FALSE, 'Allowed without restrictions'),

-- Employer transitions
('Employer', 'Professional', TRUE, FALSE, FALSE, 'Allowed without restrictions'),
('Employer', 'Tutor', TRUE, FALSE, FALSE, 'Allowed without restrictions'),
('Employer', 'Student', FALSE, FALSE, FALSE, 'Not allowed'),
('Employer', 'Client', TRUE, FALSE, FALSE, 'Allowed without restrictions'),

-- Client transitions
('Client', 'Professional', FALSE, FALSE, FALSE, 'Not allowed'),
('Client', 'Tutor', TRUE, FALSE, TRUE, 'Only if not also registered as professional'),
('Client', 'Student', FALSE, FALSE, FALSE, 'Not allowed'),
('Client', 'Employer', FALSE, FALSE, FALSE, 'Not allowed')

ON CONFLICT (from_user_type, to_user_type) DO NOTHING;

-- -----------------------------------------------------------------------------
-- Create function to get or create consistent UIN
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.get_or_create_uin_for_user(
    p_email TEXT,
    p_phone_number TEXT DEFAULT NULL
)
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
    existing_uin TEXT;
BEGIN
    -- Try to find existing UIN by email first
    SELECT uin INTO existing_uin
    FROM public.user_profiles
    WHERE email = p_email
    LIMIT 1;
    
    -- If not found by email, try by phone number
    IF existing_uin IS NULL AND p_phone_number IS NOT NULL THEN
        SELECT uin INTO existing_uin
        FROM public.user_profiles
        WHERE phone_number = p_phone_number
        LIMIT 1;
    END IF;
    
    -- If still not found, generate new UIN
    IF existing_uin IS NULL THEN
        existing_uin := public.generate_unique_uin(6);
    END IF;
    
    RETURN existing_uin;
END;
$$;

COMMENT ON FUNCTION public.get_or_create_uin_for_user(TEXT, TEXT) IS 'Gets existing UIN or creates new one for user based on email/phone';

-- -----------------------------------------------------------------------------
-- Create function to check registration permissions
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.check_registration_permission(
    p_email TEXT,
    p_new_user_type user_role
)
RETURNS TABLE (
    allowed BOOLEAN,
    reason TEXT,
    requires_suspension BOOLEAN,
    existing_user_types user_role[]
)
LANGUAGE plpgsql
AS $$
DECLARE
    existing_types user_role[];
    current_type user_role;
    permission_record RECORD;
    has_professional BOOLEAN := FALSE;
    has_student BOOLEAN := FALSE;
BEGIN
    -- Get existing user types for this email
    SELECT ARRAY_AGG(user_type) INTO existing_types
    FROM public.user_profiles
    WHERE email = p_email AND is_active = TRUE AND is_suspended = FALSE;
    
    -- If no existing types, allow registration
    IF existing_types IS NULL OR array_length(existing_types, 1) IS NULL THEN
        RETURN QUERY SELECT TRUE, 'New user registration allowed'::TEXT, FALSE, ARRAY[]::user_role[];
        RETURN;
    END IF;
    
    -- Check if user already has this type
    IF p_new_user_type = ANY(existing_types) THEN
        RETURN QUERY SELECT FALSE, format('User already registered as %s', p_new_user_type), FALSE, existing_types;
        RETURN;
    END IF;
    
    -- Check for special conditions
    has_professional := 'Professional' = ANY(existing_types);
    has_student := 'Student' = ANY(existing_types);
    
    -- Check each existing type against the new type
    FOREACH current_type IN ARRAY existing_types
    LOOP
        SELECT * INTO permission_record
        FROM public.registration_permissions
        WHERE from_user_type = current_type AND to_user_type = p_new_user_type;
        
        -- If no permission record found, default to not allowed
        IF NOT FOUND THEN
            RETURN QUERY SELECT FALSE, format('Registration from %s to %s not defined', current_type, p_new_user_type), FALSE, existing_types;
            RETURN;
        END IF;
        
        -- If not allowed, return false
        IF NOT permission_record.is_allowed THEN
            RETURN QUERY SELECT FALSE, format('Registration from %s to %s not allowed', current_type, p_new_user_type), FALSE, existing_types;
            RETURN;
        END IF;
        
        -- Check special criteria
        IF permission_record.requires_criteria THEN
            -- Special case: Student -> Tutor only if not professional
            IF current_type = 'Student' AND p_new_user_type = 'Tutor' AND has_professional THEN
                RETURN QUERY SELECT FALSE, 'Cannot register as Tutor when already registered as Professional', FALSE, existing_types;
                RETURN;
            END IF;
            
            -- Special case: Client -> Tutor only if not professional
            IF current_type = 'Client' AND p_new_user_type = 'Tutor' AND has_professional THEN
                RETURN QUERY SELECT FALSE, 'Cannot register as Tutor when already registered as Professional', FALSE, existing_types;
                RETURN;
            END IF;
        END IF;
    END LOOP;
    
    -- If we get here, registration is allowed
    -- Check if any existing type requires suspension
    SELECT requires_suspension INTO permission_record.requires_suspension
    FROM public.registration_permissions
    WHERE from_user_type = ANY(existing_types) AND to_user_type = p_new_user_type AND requires_suspension = TRUE
    LIMIT 1;
    
    RETURN QUERY SELECT TRUE, 'Registration allowed'::TEXT, COALESCE(permission_record.requires_suspension, FALSE), existing_types;
END;
$$;

COMMENT ON FUNCTION public.check_registration_permission(TEXT, user_role) IS 'Checks if user can register for new user type based on existing registrations';

-- -----------------------------------------------------------------------------
-- Create function to suspend user type
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.suspend_user_type(
    p_user_id UUID,
    p_user_type user_role,
    p_reason TEXT DEFAULT 'Account transition'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
BEGIN
    UPDATE public.user_profiles
    SET 
        is_suspended = TRUE,
        suspended_at = NOW(),
        suspended_reason = p_reason,
        updated_at = NOW()
    WHERE user_id = p_user_id AND user_type = p_user_type;
    
    RETURN FOUND;
END;
$$;

COMMENT ON FUNCTION public.suspend_user_type(UUID, user_role, TEXT) IS 'Suspends a specific user type for a user';

-- -----------------------------------------------------------------------------
-- Create indexes for performance
-- -----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON public.user_profiles(email);
CREATE INDEX IF NOT EXISTS idx_user_profiles_phone ON public.user_profiles(phone_number);
CREATE INDEX IF NOT EXISTS idx_user_profiles_uin ON public.user_profiles(uin);
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON public.user_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_profiles_active ON public.user_profiles(is_active, is_suspended);

-- -----------------------------------------------------------------------------
-- Enable Row Level Security
-- -----------------------------------------------------------------------------

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registration_permissions ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- Create RLS Policies
-- -----------------------------------------------------------------------------

-- Users can view their own profiles
CREATE POLICY "Users can view own profiles" ON public.user_profiles
    FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own profiles
CREATE POLICY "Users can insert own profiles" ON public.user_profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own profiles
CREATE POLICY "Users can update own profiles" ON public.user_profiles
    FOR UPDATE USING (auth.uid() = user_id);

-- Registration permissions are readable by all authenticated users
CREATE POLICY "Registration permissions readable by all" ON public.registration_permissions
    FOR SELECT USING (auth.role() = 'authenticated');

-- -----------------------------------------------------------------------------
-- Create trigger to update updated_at timestamp
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER update_user_profiles_updated_at
    BEFORE UPDATE ON public.user_profiles
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- -----------------------------------------------------------------------------
-- Migration of existing data
-- -----------------------------------------------------------------------------

-- Migrate existing profiles to new structure
INSERT INTO public.user_profiles (
    user_id,
    email,
    phone_number,
    full_name,
    user_type,
    uin,
    upline_uin,
    is_active,
    created_at,
    updated_at
)
SELECT 
    p.id,
    COALESCE(au.email, ''),
    p.phone_number,
    COALESCE(p.full_name, ''),
    p.user_type,
    p.uin,
    up.uin as upline_uin,
    p.is_active,
    COALESCE(au.created_at, NOW()),
    COALESCE(p.updated_at, NOW())
FROM public.profiles p
LEFT JOIN auth.users au ON p.id = au.id
LEFT JOIN public.profiles up ON p.upline_user_id = up.id
WHERE p.uin IS NOT NULL
ON CONFLICT (user_id, user_type) DO NOTHING;

COMMENT ON TABLE public.user_profiles IS 'Enhanced profiles table supporting multiple user types per user with consistent UIN system';