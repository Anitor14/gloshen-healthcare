-- Security Standards System Migration
-- Implements ISO/CCIE/CCNA/DEV NET security standards for MLM registration

-- Security Assessments Table
CREATE TABLE IF NOT EXISTS security_assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR(50) NOT NULL,
    user_type VARCHAR(20) NOT NULL,
    assessment_type VARCHAR(20) NOT NULL CHECK (assessment_type IN ('REGISTRATION', 'LOGIN', 'TRANSACTION', 'DATA_ACCESS')),
    risk_score INTEGER NOT NULL DEFAULT 0,
    risk_level VARCHAR(10) NOT NULL CHECK (risk_level IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    violations JSONB DEFAULT '[]'::jsonb,
    recommendations JSONB DEFAULT '[]'::jsonb,
    compliance_status JSONB DEFAULT '{"ISO27001": false, "CCIE": false, "CCNA": false, "DEVNET": false}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Security Audit Log Table
CREATE TABLE IF NOT EXISTS security_audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR(50) NOT NULL,
    user_type VARCHAR(20) NOT NULL,
    action VARCHAR(100) NOT NULL,
    resource VARCHAR(100) NOT NULL,
    outcome VARCHAR(10) NOT NULL CHECK (outcome IN ('SUCCESS', 'FAILURE', 'BLOCKED')),
    risk_level VARCHAR(10) NOT NULL CHECK (risk_level IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    ip_address INET,
    user_agent TEXT,
    geolocation JSONB,
    metadata JSONB DEFAULT '{}'::jsonb,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Security Policies Table
CREATE TABLE IF NOT EXISTS security_policies (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    standard VARCHAR(20) NOT NULL CHECK (standard IN ('ISO27001', 'CCIE', 'CCNA', 'DEVNET', 'CUSTOM')),
    severity VARCHAR(10) NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    rules JSONB DEFAULT '[]'::jsonb,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- MLM Permissions Table
CREATE TABLE IF NOT EXISTS mlm_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_type VARCHAR(20) NOT NULL,
    category VARCHAR(50) NOT NULL,
    permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
    security_level VARCHAR(20) NOT NULL CHECK (security_level IN ('BASIC', 'ENHANCED', 'PREMIUM', 'ENTERPRISE')),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_type, category)
);

-- Security Violations Table
CREATE TABLE IF NOT EXISTS security_violations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR(50) NOT NULL,
    rule_id VARCHAR(50) NOT NULL,
    rule_name VARCHAR(200) NOT NULL,
    severity VARCHAR(10) NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    description TEXT,
    evidence JSONB DEFAULT '{}'::jsonb,
    remediation TEXT,
    status VARCHAR(20) DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'INVESTIGATING', 'RESOLVED', 'DISMISSED')),
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Rate Limiting Table
CREATE TABLE IF NOT EXISTS rate_limiting (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    identifier VARCHAR(100) NOT NULL, -- IP address, user ID, etc.
    identifier_type VARCHAR(20) NOT NULL CHECK (identifier_type IN ('IP', 'USER', 'EMAIL', 'PHONE')),
    endpoint VARCHAR(100) NOT NULL,
    request_count INTEGER DEFAULT 1,
    window_start TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    window_end TIMESTAMP WITH TIME ZONE DEFAULT NOW() + INTERVAL '1 hour',
    is_blocked BOOLEAN DEFAULT false,
    blocked_until TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(identifier, identifier_type, endpoint)
);

-- Security Tokens Table
CREATE TABLE IF NOT EXISTS security_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    user_id VARCHAR(50) NOT NULL,
    token_type VARCHAR(20) NOT NULL CHECK (token_type IN ('ACCESS', 'REFRESH', 'RESET', 'VERIFICATION')),
    payload JSONB DEFAULT '{}'::jsonb,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    is_revoked BOOLEAN DEFAULT false,
    revoked_at TIMESTAMP WITH TIME ZONE,
    revoked_by VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_security_assessments_user_id ON security_assessments(user_id);
CREATE INDEX IF NOT EXISTS idx_security_assessments_risk_level ON security_assessments(risk_level);
CREATE INDEX IF NOT EXISTS idx_security_assessments_created_at ON security_assessments(created_at);

CREATE INDEX IF NOT EXISTS idx_security_audit_log_user_id ON security_audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_security_audit_log_action ON security_audit_log(action);
CREATE INDEX IF NOT EXISTS idx_security_audit_log_outcome ON security_audit_log(outcome);
CREATE INDEX IF NOT EXISTS idx_security_audit_log_risk_level ON security_audit_log(risk_level);
CREATE INDEX IF NOT EXISTS idx_security_audit_log_timestamp ON security_audit_log(timestamp);
CREATE INDEX IF NOT EXISTS idx_security_audit_log_ip_address ON security_audit_log(ip_address);

CREATE INDEX IF NOT EXISTS idx_security_policies_standard ON security_policies(standard);
CREATE INDEX IF NOT EXISTS idx_security_policies_is_active ON security_policies(is_active);

CREATE INDEX IF NOT EXISTS idx_mlm_permissions_user_type ON mlm_permissions(user_type);
CREATE INDEX IF NOT EXISTS idx_mlm_permissions_security_level ON mlm_permissions(security_level);

CREATE INDEX IF NOT EXISTS idx_security_violations_user_id ON security_violations(user_id);
CREATE INDEX IF NOT EXISTS idx_security_violations_severity ON security_violations(severity);
CREATE INDEX IF NOT EXISTS idx_security_violations_status ON security_violations(status);
CREATE INDEX IF NOT EXISTS idx_security_violations_created_at ON security_violations(created_at);

CREATE INDEX IF NOT EXISTS idx_rate_limiting_identifier ON rate_limiting(identifier, identifier_type);
CREATE INDEX IF NOT EXISTS idx_rate_limiting_endpoint ON rate_limiting(endpoint);
CREATE INDEX IF NOT EXISTS idx_rate_limiting_window_end ON rate_limiting(window_end);
CREATE INDEX IF NOT EXISTS idx_rate_limiting_is_blocked ON rate_limiting(is_blocked);

CREATE INDEX IF NOT EXISTS idx_security_tokens_token_hash ON security_tokens(token_hash);
CREATE INDEX IF NOT EXISTS idx_security_tokens_user_id ON security_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_security_tokens_expires_at ON security_tokens(expires_at);
CREATE INDEX IF NOT EXISTS idx_security_tokens_is_revoked ON security_tokens(is_revoked);

-- Enable Row Level Security (RLS)
ALTER TABLE security_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE mlm_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_violations ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limiting ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_tokens ENABLE ROW LEVEL SECURITY;

-- RLS Policies for security_assessments
CREATE POLICY "Users can view their own security assessments" ON security_assessments
    FOR SELECT USING (auth.uid()::text = user_id OR auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "System can insert security assessments" ON security_assessments
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins can update security assessments" ON security_assessments
    FOR UPDATE USING (auth.jwt() ->> 'role' = 'admin');

-- RLS Policies for security_audit_log
CREATE POLICY "Admins can view security audit log" ON security_audit_log
    FOR SELECT USING (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "System can insert security audit log" ON security_audit_log
    FOR INSERT WITH CHECK (true);

-- RLS Policies for security_policies
CREATE POLICY "Everyone can view active security policies" ON security_policies
    FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage security policies" ON security_policies
    FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- RLS Policies for mlm_permissions
CREATE POLICY "Everyone can view MLM permissions" ON mlm_permissions
    FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can manage MLM permissions" ON mlm_permissions
    FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- RLS Policies for security_violations
CREATE POLICY "Users can view their own security violations" ON security_violations
    FOR SELECT USING (auth.uid()::text = user_id OR auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "System can insert security violations" ON security_violations
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins can update security violations" ON security_violations
    FOR UPDATE USING (auth.jwt() ->> 'role' = 'admin');

-- RLS Policies for rate_limiting
CREATE POLICY "System can manage rate limiting" ON rate_limiting
    FOR ALL USING (true);

-- RLS Policies for security_tokens
CREATE POLICY "Users can view their own security tokens" ON security_tokens
    FOR SELECT USING (auth.uid()::text = user_id OR auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "System can manage security tokens" ON security_tokens
    FOR ALL USING (true);

-- Functions for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at timestamps
CREATE TRIGGER update_security_assessments_updated_at BEFORE UPDATE ON security_assessments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_security_policies_updated_at BEFORE UPDATE ON security_policies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_mlm_permissions_updated_at BEFORE UPDATE ON mlm_permissions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_security_violations_updated_at BEFORE UPDATE ON security_violations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_rate_limiting_updated_at BEFORE UPDATE ON rate_limiting
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_security_tokens_updated_at BEFORE UPDATE ON security_tokens
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to clean up expired rate limiting entries
CREATE OR REPLACE FUNCTION cleanup_expired_rate_limiting()
RETURNS void AS $$
BEGIN
    DELETE FROM rate_limiting 
    WHERE window_end < NOW() - INTERVAL '1 day'
    AND is_blocked = false;
    
    -- Reset blocked entries that have expired
    UPDATE rate_limiting 
    SET is_blocked = false, blocked_until = NULL
    WHERE blocked_until < NOW();
END;
$$ LANGUAGE plpgsql;

-- Function to clean up expired security tokens
CREATE OR REPLACE FUNCTION cleanup_expired_security_tokens()
RETURNS void AS $$
BEGIN
    DELETE FROM security_tokens 
    WHERE expires_at < NOW() - INTERVAL '7 days';
END;
$$ LANGUAGE plpgsql;

-- Function to calculate security risk score
CREATE OR REPLACE FUNCTION calculate_security_risk_score(
    user_id_param VARCHAR(50),
    time_window_hours INTEGER DEFAULT 24
)
RETURNS INTEGER AS $$
DECLARE
    risk_score INTEGER := 0;
    violation_count INTEGER;
    failed_attempts INTEGER;
    blocked_attempts INTEGER;
BEGIN
    -- Count security violations in time window
    SELECT COUNT(*) INTO violation_count
    FROM security_violations
    WHERE user_id = user_id_param
    AND created_at > NOW() - (time_window_hours || ' hours')::INTERVAL
    AND status = 'OPEN';
    
    -- Count failed login attempts
    SELECT COUNT(*) INTO failed_attempts
    FROM security_audit_log
    WHERE user_id = user_id_param
    AND action = 'LOGIN'
    AND outcome = 'FAILURE'
    AND timestamp > NOW() - (time_window_hours || ' hours')::INTERVAL;
    
    -- Count blocked attempts
    SELECT COUNT(*) INTO blocked_attempts
    FROM security_audit_log
    WHERE user_id = user_id_param
    AND outcome = 'BLOCKED'
    AND timestamp > NOW() - (time_window_hours || ' hours')::INTERVAL;
    
    -- Calculate risk score
    risk_score := (violation_count * 5) + (failed_attempts * 2) + (blocked_attempts * 10);
    
    RETURN COALESCE(risk_score, 0);
END;
$$ LANGUAGE plpgsql;

-- Function to check rate limiting
CREATE OR REPLACE FUNCTION check_rate_limit(
    identifier_param VARCHAR(100),
    identifier_type_param VARCHAR(20),
    endpoint_param VARCHAR(100),
    max_requests INTEGER DEFAULT 100,
    window_minutes INTEGER DEFAULT 60
)
RETURNS BOOLEAN AS $$
DECLARE
    current_count INTEGER;
    window_start_time TIMESTAMP WITH TIME ZONE;
    is_currently_blocked BOOLEAN;
BEGIN
    window_start_time := NOW() - (window_minutes || ' minutes')::INTERVAL;
    
    -- Check if currently blocked
    SELECT is_blocked INTO is_currently_blocked
    FROM rate_limiting
    WHERE identifier = identifier_param
    AND identifier_type = identifier_type_param
    AND endpoint = endpoint_param
    AND (blocked_until IS NULL OR blocked_until > NOW());
    
    IF is_currently_blocked = true THEN
        RETURN false;
    END IF;
    
    -- Get current request count in window
    SELECT COALESCE(request_count, 0) INTO current_count
    FROM rate_limiting
    WHERE identifier = identifier_param
    AND identifier_type = identifier_type_param
    AND endpoint = endpoint_param
    AND window_start > window_start_time;
    
    -- Check if limit exceeded
    IF current_count >= max_requests THEN
        -- Block for next hour
        UPDATE rate_limiting
        SET is_blocked = true, blocked_until = NOW() + INTERVAL '1 hour'
        WHERE identifier = identifier_param
        AND identifier_type = identifier_type_param
        AND endpoint = endpoint_param;
        
        RETURN false;
    END IF;
    
    -- Update or insert rate limiting record
    INSERT INTO rate_limiting (identifier, identifier_type, endpoint, request_count, window_start, window_end)
    VALUES (identifier_param, identifier_type_param, endpoint_param, 1, NOW(), NOW() + (window_minutes || ' minutes')::INTERVAL)
    ON CONFLICT (identifier, identifier_type, endpoint)
    DO UPDATE SET
        request_count = CASE
            WHEN rate_limiting.window_start > window_start_time THEN rate_limiting.request_count + 1
            ELSE 1
        END,
        window_start = CASE
            WHEN rate_limiting.window_start <= window_start_time THEN NOW()
            ELSE rate_limiting.window_start
        END,
        window_end = CASE
            WHEN rate_limiting.window_start <= window_start_time THEN NOW() + (window_minutes || ' minutes')::INTERVAL
            ELSE rate_limiting.window_end
        END,
        updated_at = NOW();
    
    RETURN true;
END;
$$ LANGUAGE plpgsql;

-- Insert initial security policies
INSERT INTO security_policies (id, name, description, standard, severity, rules, is_active) VALUES
('ISO27001-001', 'ISO 27001 Information Security Management', 'Comprehensive information security management system', 'ISO27001', 'CRITICAL', 
'[{"id": "ISO27001-R001", "name": "Strong Authentication", "description": "Require strong authentication for all user registrations", "ruleType": "AUTHENTICATION", "condition": "registration.userType === \"PROFESSIONAL\" && (!registration.email || !registration.phoneNumber)", "action": "DENY", "parameters": {"requireEmail": true, "requirePhone": true, "requireAffiliateNumber": true}, "isActive": true}]'::jsonb, true),

('CCIE-001', 'CCIE Network Security', 'Advanced network security controls', 'CCIE', 'HIGH',
'[{"id": "CCIE-R001", "name": "Network Segmentation", "description": "Implement network segmentation for different user types", "ruleType": "NETWORK", "condition": "user.userType !== \"PROFESSIONAL\" && resource.securityLevel === \"HIGH\"", "action": "QUARANTINE", "parameters": {"networkSegmentation": true, "vlanIsolation": true}, "isActive": true}]'::jsonb, true),

('CCNA-001', 'CCNA Network Fundamentals Security', 'Basic network security fundamentals', 'CCNA', 'MEDIUM',
'[{"id": "CCNA-R001", "name": "Basic Firewall Rules", "description": "Implement basic firewall protection", "ruleType": "NETWORK", "condition": "request.source.isUntrusted === true", "action": "DENY", "parameters": {"firewallEnabled": true, "basicFiltering": true}, "isActive": true}]'::jsonb, true),

('DEVNET-001', 'DevNet API Security', 'API security and development best practices', 'DEVNET', 'HIGH',
'[{"id": "DEVNET-R001", "name": "API Rate Limiting", "description": "Implement rate limiting for API endpoints", "ruleType": "NETWORK", "condition": "api.requestCount > api.rateLimit", "action": "DENY", "parameters": {"rateLimit": 100, "timeWindow": 3600, "burstLimit": 10}, "isActive": true}]'::jsonb, true);

-- Insert initial MLM permissions
INSERT INTO mlm_permissions (user_type, category, permissions, security_level, is_active) VALUES
('PROFESSIONAL', 'ALL', '{"canRegisterDownlines": true, "canViewMLMTree": true, "canEditProfile": true, "canWithdrawCommissions": true, "canAccessReports": true, "maxDownlineDepth": 10, "maxRegistrationsPerDay": 50, "requiresApproval": false}'::jsonb, 'ENTERPRISE', true),

('TUTOR', 'ALL', '{"canRegisterDownlines": true, "canViewMLMTree": true, "canEditProfile": true, "canWithdrawCommissions": true, "canAccessReports": false, "maxDownlineDepth": 5, "maxRegistrationsPerDay": 20, "requiresApproval": false}'::jsonb, 'PREMIUM', true),

('EMPLOYER', 'ALL', '{"canRegisterDownlines": true, "canViewMLMTree": false, "canEditProfile": true, "canWithdrawCommissions": false, "canAccessReports": false, "maxDownlineDepth": 3, "maxRegistrationsPerDay": 10, "requiresApproval": true}'::jsonb, 'ENHANCED', true),

('CLIENT', 'ALL', '{"canRegisterDownlines": false, "canViewMLMTree": false, "canEditProfile": true, "canWithdrawCommissions": false, "canAccessReports": false, "maxDownlineDepth": 0, "maxRegistrationsPerDay": 0, "requiresApproval": true}'::jsonb, 'BASIC', true),

('STUDENT', 'ALL', '{"canRegisterDownlines": false, "canViewMLMTree": false, "canEditProfile": true, "canWithdrawCommissions": false, "canAccessReports": false, "maxDownlineDepth": 0, "maxRegistrationsPerDay": 0, "requiresApproval": true}'::jsonb, 'BASIC', true);

-- Create a scheduled job to clean up expired entries (requires pg_cron extension)
-- SELECT cron.schedule('cleanup-rate-limiting', '0 */6 * * *', 'SELECT cleanup_expired_rate_limiting();');
-- SELECT cron.schedule('cleanup-security-tokens', '0 2 * * *', 'SELECT cleanup_expired_security_tokens();');

COMMIT;