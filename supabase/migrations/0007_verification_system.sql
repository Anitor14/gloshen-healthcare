-- Migration: Enhanced Verification System for Non-Professional Users
-- This migration adds SMS verification capabilities and phone verification tracking

-- Create SMS verifications table
CREATE TABLE IF NOT EXISTS sms_verifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    phone_number TEXT NOT NULL,
    verification_code TEXT NOT NULL,
    verification_id TEXT NOT NULL UNIQUE,
    verified BOOLEAN DEFAULT FALSE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add phone verification column to profiles if it doesn't exist
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS phone_verified BOOLEAN DEFAULT FALSE;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_sms_verifications_phone ON sms_verifications(phone_number);
CREATE INDEX IF NOT EXISTS idx_sms_verifications_verification_id ON sms_verifications(verification_id);
CREATE INDEX IF NOT EXISTS idx_sms_verifications_expires_at ON sms_verifications(expires_at);
CREATE INDEX IF NOT EXISTS idx_profiles_phone_verified ON profiles(phone_verified);
CREATE INDEX IF NOT EXISTS idx_profiles_mlm_registered ON profiles(mlm_registered);

-- Enable RLS on sms_verifications table
ALTER TABLE sms_verifications ENABLE ROW LEVEL SECURITY;

-- RLS policies for sms_verifications
CREATE POLICY "Users can manage their own SMS verifications" ON sms_verifications
    FOR ALL USING (phone_number IN (
        SELECT phone_number FROM profiles WHERE id = auth.uid()
    ));

-- Service role can manage all SMS verifications
CREATE POLICY "Service role can manage all SMS verifications" ON sms_verifications
    FOR ALL USING (auth.role() = 'service_role');

-- Function to clean up expired SMS verifications
CREATE OR REPLACE FUNCTION cleanup_expired_sms_verifications()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    DELETE FROM sms_verifications 
    WHERE expires_at < NOW() - INTERVAL '1 hour';
END;
$$;

-- Function to check if user needs MLM registration after verification
CREATE OR REPLACE FUNCTION check_mlm_registration_eligibility(user_id UUID)
RETURNS TABLE (
    needs_mlm_registration BOOLEAN,
    email_verified BOOLEAN,
    phone_verified BOOLEAN,
    user_type TEXT,
    mlm_registered BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    profile_record RECORD;
    auth_user RECORD;
BEGIN
    -- Get profile information
    SELECT p.phone_verified, p.user_type, p.mlm_registered
    INTO profile_record
    FROM profiles p
    WHERE p.id = user_id;
    
    -- Get auth user information
    SELECT au.email_confirmed_at IS NOT NULL as email_confirmed
    INTO auth_user
    FROM auth.users au
    WHERE au.id = user_id;
    
    -- Return eligibility status
    RETURN QUERY SELECT 
        -- Needs MLM registration if not professional, both verifications complete, and not already registered
        (profile_record.user_type != 'professional' AND 
         COALESCE(auth_user.email_confirmed, FALSE) AND 
         COALESCE(profile_record.phone_verified, FALSE) AND 
         NOT COALESCE(profile_record.mlm_registered, FALSE)) as needs_mlm_registration,
        COALESCE(auth_user.email_confirmed, FALSE) as email_verified,
        COALESCE(profile_record.phone_verified, FALSE) as phone_verified,
        profile_record.user_type,
        COALESCE(profile_record.mlm_registered, FALSE) as mlm_registered;
END;
$$;

-- Function to mark phone as verified and trigger MLM registration if eligible
CREATE OR REPLACE FUNCTION mark_phone_verified(user_id UUID)
RETURNS TABLE (
    success BOOLEAN,
    message TEXT,
    should_register_mlm BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    eligibility_record RECORD;
BEGIN
    -- Update phone verification status
    UPDATE profiles 
    SET phone_verified = TRUE, updated_at = NOW()
    WHERE id = user_id;
    
    -- Check if user is now eligible for MLM registration
    SELECT * INTO eligibility_record
    FROM check_mlm_registration_eligibility(user_id);
    
    RETURN QUERY SELECT 
        TRUE as success,
        'Phone number verified successfully' as message,
        eligibility_record.needs_mlm_registration as should_register_mlm;
END;
$$;

-- Enhanced function to handle new user registration with verification requirements
CREATE OR REPLACE FUNCTION handle_new_user_with_verification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    user_type TEXT;
    is_professional BOOLEAN;
BEGIN
    -- Get user type from metadata
    user_type := COALESCE(NEW.raw_user_meta_data->>'user_type', 'student');
    is_professional := (user_type = 'professional');
    
    -- Insert into profiles table
    INSERT INTO profiles (
        id,
        email,
        first_name,
        last_name,
        full_name,
        user_type,
        phone_number,
        uin,
        upline_uin,
        mlm_registered,
        phone_verified,
        setup_2fa,
        affiliate_link,
        profession,
        institution,
        created_at,
        updated_at
    ) VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
        COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
        COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
        user_type,
        COALESCE(NEW.raw_user_meta_data->>'phone_number', ''),
        COALESCE(NEW.raw_user_meta_data->>'uin', ''),
        COALESCE(NEW.raw_user_meta_data->>'upline_uin', ''),
        -- Professionals are registered in MLM immediately, others wait for verification
        COALESCE((NEW.raw_user_meta_data->>'mlm_registered')::BOOLEAN, is_professional),
        -- Professionals don't need phone verification, others do
        is_professional,
        COALESCE((NEW.raw_user_meta_data->>'setup_2fa')::BOOLEAN, FALSE),
        COALESCE(NEW.raw_user_meta_data->>'affiliate_link', ''),
        COALESCE(NEW.raw_user_meta_data->>'profession', ''),
        COALESCE(NEW.raw_user_meta_data->>'institution', ''),
        NOW(),
        NOW()
    );
    
    RETURN NEW;
END;
$$;

-- Update the trigger to use the new function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION handle_new_user_with_verification();

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated, anon;
GRANT ALL ON sms_verifications TO authenticated, anon;
GRANT EXECUTE ON FUNCTION cleanup_expired_sms_verifications() TO service_role;
GRANT EXECUTE ON FUNCTION check_mlm_registration_eligibility(UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION mark_phone_verified(UUID) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION handle_new_user_with_verification() TO service_role;

-- Create a scheduled job to clean up expired verifications (if pg_cron is available)
-- This would typically be set up separately in production
-- SELECT cron.schedule('cleanup-expired-sms', '0 * * * *', 'SELECT cleanup_expired_sms_verifications();');

COMMIT;