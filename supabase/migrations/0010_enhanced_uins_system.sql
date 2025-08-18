-- Enhanced UINS System Migration
-- Supports secure registration, duplicate prevention, and MLM tree management
-- Compliant with ISO/CCIE/CCNA/DEV NET security standards

-- -----------------------------------------------------------------------------
-- UINS Sequences Table
-- -----------------------------------------------------------------------------
-- Tracks sequence numbers for UINS generation (P-MD1a12 format)
CREATE TABLE IF NOT EXISTS public.uins_sequences (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_type TEXT NOT NULL CHECK (user_type IN ('PROFESSIONAL', 'TUTOR', 'EMPLOYER', 'CLIENT', 'STUDENT')),
    category TEXT NOT NULL,
    current_node INTEGER DEFAULT 1 NOT NULL,
    current_subnode CHAR(1) DEFAULT 'a' NOT NULL,
    current_number INTEGER DEFAULT 1 NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_type, category)
);

-- -----------------------------------------------------------------------------
-- Secure Registrations Table (Full Registrations)
-- -----------------------------------------------------------------------------
-- Stores users with both email and phone (assigned to MLM tree)
CREATE TABLE IF NOT EXISTS public.secure_registrations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    uin TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE,
    phone_number TEXT UNIQUE,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    user_type TEXT NOT NULL CHECK (user_type IN ('PROFESSIONAL', 'TUTOR', 'EMPLOYER', 'CLIENT', 'STUDENT')),
    category TEXT NOT NULL,
    upline_uin TEXT,
    has_full_registration BOOLEAN DEFAULT true,
    security_level TEXT DEFAULT 'LOW' CHECK (security_level IN ('LOW', 'MEDIUM', 'HIGH')),
    registration_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT true,
    total_earnings DECIMAL(10,2) DEFAULT 0.00,
    mlm_level INTEGER DEFAULT 1,
    affiliate_number TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT fk_upline_uin FOREIGN KEY (upline_uin) REFERENCES public.secure_registrations(uin),
    CONSTRAINT check_email_or_phone CHECK (email IS NOT NULL OR phone_number IS NOT NULL),
    CONSTRAINT check_professional_requirements CHECK (
        (user_type != 'PROFESSIONAL') OR 
        (user_type = 'PROFESSIONAL' AND email IS NOT NULL AND phone_number IS NOT NULL AND affiliate_number IS NOT NULL)
    )
);

-- -----------------------------------------------------------------------------
-- Partial Registrations Table (Email OR Phone only)
-- -----------------------------------------------------------------------------
-- Stores users with only email OR phone (not assigned to MLM tree)
CREATE TABLE IF NOT EXISTS public.partial_registrations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    uin TEXT UNIQUE NOT NULL,
    email TEXT,
    phone_number TEXT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    user_type TEXT NOT NULL CHECK (user_type IN ('TUTOR', 'EMPLOYER', 'CLIENT', 'STUDENT')),
    category TEXT NOT NULL,
    has_full_registration BOOLEAN DEFAULT false,
    security_level TEXT DEFAULT 'LOW' CHECK (security_level IN ('LOW', 'MEDIUM', 'HIGH')),
    registration_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT check_partial_email_or_phone CHECK (email IS NOT NULL OR phone_number IS NOT NULL),
    CONSTRAINT check_not_both_email_and_phone CHECK (NOT (email IS NOT NULL AND phone_number IS NOT NULL)),
    CONSTRAINT check_no_professionals CHECK (user_type != 'PROFESSIONAL')
);

-- -----------------------------------------------------------------------------
-- MLM Tree Relationships Table
-- -----------------------------------------------------------------------------
-- Tracks MLM hierarchy and downline relationships
CREATE TABLE IF NOT EXISTS public.mlm_tree_relationships (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    parent_uin TEXT NOT NULL,
    child_uin TEXT NOT NULL,
    relationship_level INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Constraints
    CONSTRAINT fk_parent_uin FOREIGN KEY (parent_uin) REFERENCES public.secure_registrations(uin),
    CONSTRAINT fk_child_uin FOREIGN KEY (child_uin) REFERENCES public.secure_registrations(uin),
    CONSTRAINT unique_parent_child UNIQUE(parent_uin, child_uin),
    CONSTRAINT no_self_reference CHECK (parent_uin != child_uin)
);

-- -----------------------------------------------------------------------------
-- Registration Audit Log
-- -----------------------------------------------------------------------------
-- Tracks all registration attempts for security monitoring
CREATE TABLE IF NOT EXISTS public.registration_audit_log (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email TEXT,
    phone_number TEXT,
    user_type TEXT,
    registration_status TEXT NOT NULL CHECK (registration_status IN ('SUCCESS', 'FAILED', 'BLOCKED', 'SUSPICIOUS')),
    failure_reason TEXT,
    security_violations TEXT[],
    risk_level TEXT CHECK (risk_level IN ('LOW', 'MEDIUM', 'HIGH')),
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- -----------------------------------------------------------------------------
-- Indexes for Performance
-- -----------------------------------------------------------------------------

-- UINS Sequences indexes
CREATE INDEX IF NOT EXISTS idx_uins_sequences_user_type_category ON public.uins_sequences(user_type, category);

-- Secure Registrations indexes
CREATE INDEX IF NOT EXISTS idx_secure_registrations_uin ON public.secure_registrations(uin);
CREATE INDEX IF NOT EXISTS idx_secure_registrations_email ON public.secure_registrations(email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_secure_registrations_phone ON public.secure_registrations(phone_number) WHERE phone_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_secure_registrations_upline ON public.secure_registrations(upline_uin) WHERE upline_uin IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_secure_registrations_user_type ON public.secure_registrations(user_type);
CREATE INDEX IF NOT EXISTS idx_secure_registrations_active ON public.secure_registrations(is_active) WHERE is_active = true;

-- Partial Registrations indexes
CREATE INDEX IF NOT EXISTS idx_partial_registrations_uin ON public.partial_registrations(uin);
CREATE INDEX IF NOT EXISTS idx_partial_registrations_email ON public.partial_registrations(email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_partial_registrations_phone ON public.partial_registrations(phone_number) WHERE phone_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_partial_registrations_user_type ON public.partial_registrations(user_type);

-- MLM Tree indexes
CREATE INDEX IF NOT EXISTS idx_mlm_tree_parent ON public.mlm_tree_relationships(parent_uin);
CREATE INDEX IF NOT EXISTS idx_mlm_tree_child ON public.mlm_tree_relationships(child_uin);
CREATE INDEX IF NOT EXISTS idx_mlm_tree_level ON public.mlm_tree_relationships(relationship_level);

-- Audit Log indexes
CREATE INDEX IF NOT EXISTS idx_audit_log_email ON public.registration_audit_log(email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_log_phone ON public.registration_audit_log(phone_number) WHERE phone_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_log_status ON public.registration_audit_log(registration_status);
CREATE INDEX IF NOT EXISTS idx_audit_log_risk_level ON public.registration_audit_log(risk_level);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON public.registration_audit_log(created_at);

-- -----------------------------------------------------------------------------
-- Row Level Security (RLS) Policies
-- -----------------------------------------------------------------------------

-- Enable RLS on all tables
ALTER TABLE public.uins_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.secure_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partial_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mlm_tree_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registration_audit_log ENABLE ROW LEVEL SECURITY;

-- UINS Sequences policies (admin only)
CREATE POLICY "Admin can manage UINS sequences" ON public.uins_sequences
    FOR ALL TO service_role USING (true);

-- Secure Registrations policies
CREATE POLICY "Users can view their own secure registration" ON public.secure_registrations
    FOR SELECT TO authenticated
    USING (auth.uid()::text = uin OR auth.jwt() ->> 'uin' = uin);

CREATE POLICY "Service role can manage secure registrations" ON public.secure_registrations
    FOR ALL TO service_role USING (true);

-- Partial Registrations policies
CREATE POLICY "Users can view their own partial registration" ON public.partial_registrations
    FOR SELECT TO authenticated
    USING (auth.uid()::text = uin OR auth.jwt() ->> 'uin' = uin);

CREATE POLICY "Service role can manage partial registrations" ON public.partial_registrations
    FOR ALL TO service_role USING (true);

-- MLM Tree policies
CREATE POLICY "Users can view their MLM relationships" ON public.mlm_tree_relationships
    FOR SELECT TO authenticated
    USING (parent_uin = auth.jwt() ->> 'uin' OR child_uin = auth.jwt() ->> 'uin');

CREATE POLICY "Service role can manage MLM relationships" ON public.mlm_tree_relationships
    FOR ALL TO service_role USING (true);

-- Audit Log policies (admin only)
CREATE POLICY "Service role can manage audit logs" ON public.registration_audit_log
    FOR ALL TO service_role USING (true);

-- -----------------------------------------------------------------------------
-- Functions and Triggers
-- -----------------------------------------------------------------------------

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_uins_sequences_updated_at
    BEFORE UPDATE ON public.uins_sequences
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_secure_registrations_updated_at
    BEFORE UPDATE ON public.secure_registrations
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_partial_registrations_updated_at
    BEFORE UPDATE ON public.partial_registrations
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to automatically create MLM tree relationship
CREATE OR REPLACE FUNCTION public.create_mlm_relationship()
RETURNS TRIGGER AS $$
BEGIN
    -- Only create relationship for full registrations with upline
    IF NEW.has_full_registration = true AND NEW.upline_uin IS NOT NULL THEN
        INSERT INTO public.mlm_tree_relationships (parent_uin, child_uin, relationship_level)
        VALUES (NEW.upline_uin, NEW.uin, 1)
        ON CONFLICT (parent_uin, child_uin) DO NOTHING;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to create MLM relationship on secure registration
CREATE TRIGGER create_mlm_relationship_trigger
    AFTER INSERT ON public.secure_registrations
    FOR EACH ROW EXECUTE FUNCTION public.create_mlm_relationship();

-- Function to prevent duplicate registrations
CREATE OR REPLACE FUNCTION public.prevent_duplicate_registration()
RETURNS TRIGGER AS $$
BEGIN
    -- Check for existing email in secure_registrations
    IF NEW.email IS NOT NULL THEN
        IF EXISTS (SELECT 1 FROM public.secure_registrations WHERE email = NEW.email AND id != COALESCE(NEW.id, gen_random_uuid())) THEN
            RAISE EXCEPTION 'Email already registered in secure_registrations';
        END IF;
        
        IF EXISTS (SELECT 1 FROM public.partial_registrations WHERE email = NEW.email) THEN
            RAISE EXCEPTION 'Email already registered in partial_registrations';
        END IF;
    END IF;
    
    -- Check for existing phone in secure_registrations
    IF NEW.phone_number IS NOT NULL THEN
        IF EXISTS (SELECT 1 FROM public.secure_registrations WHERE phone_number = NEW.phone_number AND id != COALESCE(NEW.id, gen_random_uuid())) THEN
            RAISE EXCEPTION 'Phone number already registered in secure_registrations';
        END IF;
        
        IF EXISTS (SELECT 1 FROM public.partial_registrations WHERE phone_number = NEW.phone_number) THEN
            RAISE EXCEPTION 'Phone number already registered in partial_registrations';
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers to prevent duplicates
CREATE TRIGGER prevent_duplicate_secure_registration
    BEFORE INSERT OR UPDATE ON public.secure_registrations
    FOR EACH ROW EXECUTE FUNCTION public.prevent_duplicate_registration();

CREATE TRIGGER prevent_duplicate_partial_registration
    BEFORE INSERT OR UPDATE ON public.partial_registrations
    FOR EACH ROW EXECUTE FUNCTION public.prevent_duplicate_registration();

-- -----------------------------------------------------------------------------
-- Initial Data
-- -----------------------------------------------------------------------------

-- Insert NUMERO UNO (organization account)
INSERT INTO public.secure_registrations (
    uin, email, phone_number, first_name, last_name, 
    user_type, category, has_full_registration, 
    security_level, mlm_level, is_active
) VALUES (
    'P-MD1a1', 'admin@glohsen.com', '+1000000000', 
    'GLOHSEN', 'Organization', 'PROFESSIONAL', 'MD', 
    true, 'LOW', 0, true
) ON CONFLICT (uin) DO NOTHING;

-- Initialize sequences for common user types and categories
INSERT INTO public.uins_sequences (user_type, category, current_node, current_subnode, current_number) VALUES
    ('PROFESSIONAL', 'MD', 1, 'a', 2),
    ('TUTOR', 'MD', 1, 'a', 1),
    ('EMPLOYER', 'HR', 1, 'a', 1),
    ('CLIENT', 'IN', 1, 'a', 1),
    ('STUDENT', 'UG', 1, 'a', 1)
ON CONFLICT (user_type, category) DO NOTHING;

-- Grant necessary permissions
GRANT ALL ON public.uins_sequences TO service_role;
GRANT ALL ON public.secure_registrations TO service_role;
GRANT ALL ON public.partial_registrations TO service_role;
GRANT ALL ON public.mlm_tree_relationships TO service_role;
GRANT ALL ON public.registration_audit_log TO service_role;

GRANT SELECT ON public.secure_registrations TO authenticated;
GRANT SELECT ON public.partial_registrations TO authenticated;
GRANT SELECT ON public.mlm_tree_relationships TO authenticated;

-- Create indexes for better performance
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_secure_registrations_composite 
    ON public.secure_registrations(user_type, is_active, created_at);
    
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_partial_registrations_composite 
    ON public.partial_registrations(user_type, is_active, created_at);

COMMIT;