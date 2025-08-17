-- URL Shortener Schema
-- This migration adds tables for URL shortening functionality used in affiliate links

-- Create short_urls table
CREATE TABLE IF NOT EXISTS public.short_urls (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    short_code TEXT NOT NULL UNIQUE,
    original_url TEXT NOT NULL,
    created_by UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    click_count INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    expires_at TIMESTAMP WITH TIME ZONE,
    
    -- Constraints
    CONSTRAINT short_code_length CHECK (length(short_code) >= 3 AND length(short_code) <= 20),
    CONSTRAINT original_url_format CHECK (original_url ~ '^https?://.*')
);

-- Create url_clicks table for tracking clicks
CREATE TABLE IF NOT EXISTS public.url_clicks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    short_code TEXT NOT NULL REFERENCES public.short_urls(short_code) ON DELETE CASCADE,
    clicked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    user_agent TEXT,
    ip_address INET,
    referrer TEXT,
    
    -- Index for performance
    CONSTRAINT fk_short_code FOREIGN KEY (short_code) REFERENCES public.short_urls(short_code)
);

-- Create affiliate_link_stats table for tracking affiliate performance
CREATE TABLE IF NOT EXISTS public.affiliate_link_stats (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    affiliate_code TEXT NOT NULL,
    upline_uin TEXT NOT NULL,
    total_clicks INTEGER DEFAULT 0,
    total_signups INTEGER DEFAULT 0,
    conversion_rate DECIMAL(5,2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Unique constraint
    UNIQUE(affiliate_code, upline_uin)
);

-- Create affiliate_activities table for tracking individual activities
CREATE TABLE IF NOT EXISTS public.affiliate_activities (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    affiliate_code TEXT NOT NULL,
    upline_uin TEXT NOT NULL,
    activity_type TEXT NOT NULL CHECK (activity_type IN ('click', 'signup', 'conversion')),
    user_email TEXT,
    new_user_uin TEXT,
    user_agent TEXT,
    ip_address INET,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_short_urls_short_code ON public.short_urls(short_code);
CREATE INDEX IF NOT EXISTS idx_short_urls_created_by ON public.short_urls(created_by);
CREATE INDEX IF NOT EXISTS idx_short_urls_created_at ON public.short_urls(created_at);
CREATE INDEX IF NOT EXISTS idx_short_urls_is_active ON public.short_urls(is_active);

CREATE INDEX IF NOT EXISTS idx_url_clicks_short_code ON public.url_clicks(short_code);
CREATE INDEX IF NOT EXISTS idx_url_clicks_clicked_at ON public.url_clicks(clicked_at);

CREATE INDEX IF NOT EXISTS idx_affiliate_stats_upline_uin ON public.affiliate_link_stats(upline_uin);
CREATE INDEX IF NOT EXISTS idx_affiliate_stats_affiliate_code ON public.affiliate_link_stats(affiliate_code);

CREATE INDEX IF NOT EXISTS idx_affiliate_activities_upline_uin ON public.affiliate_activities(upline_uin);
CREATE INDEX IF NOT EXISTS idx_affiliate_activities_affiliate_code ON public.affiliate_activities(affiliate_code);
CREATE INDEX IF NOT EXISTS idx_affiliate_activities_type ON public.affiliate_activities(activity_type);
CREATE INDEX IF NOT EXISTS idx_affiliate_activities_created_at ON public.affiliate_activities(created_at);

-- Create updated_at trigger for short_urls
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_short_urls_updated_at
    BEFORE UPDATE ON public.short_urls
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_affiliate_stats_updated_at
    BEFORE UPDATE ON public.affiliate_link_stats
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- RLS Policies
ALTER TABLE public.short_urls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.url_clicks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_link_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affiliate_activities ENABLE ROW LEVEL SECURITY;

-- Short URLs policies
CREATE POLICY "Users can view their own short URLs" ON public.short_urls
    FOR SELECT TO authenticated
    USING (created_by = auth.uid());

CREATE POLICY "Users can create short URLs" ON public.short_urls
    FOR INSERT TO authenticated
    WITH CHECK (created_by = auth.uid());

CREATE POLICY "Users can update their own short URLs" ON public.short_urls
    FOR UPDATE TO authenticated
    USING (created_by = auth.uid())
    WITH CHECK (created_by = auth.uid());

CREATE POLICY "System can manage short URLs" ON public.short_urls
    FOR ALL TO service_role
    USING (true);

-- URL clicks policies (read-only for users, full access for system)
CREATE POLICY "Users can view clicks for their URLs" ON public.url_clicks
    FOR SELECT TO authenticated
    USING (
        short_code IN (
            SELECT short_code FROM public.short_urls 
            WHERE created_by = auth.uid()
        )
    );

CREATE POLICY "System can manage URL clicks" ON public.url_clicks
    FOR ALL TO service_role
    USING (true);

-- Affiliate stats policies
CREATE POLICY "Users can view their affiliate stats" ON public.affiliate_link_stats
    FOR SELECT TO authenticated
    USING (
        upline_uin IN (
            SELECT uin FROM public.profiles 
            WHERE id = auth.uid()
        )
    );

CREATE POLICY "System can manage affiliate stats" ON public.affiliate_link_stats
    FOR ALL TO service_role
    USING (true);

-- Affiliate activities policies
CREATE POLICY "Users can view their affiliate activities" ON public.affiliate_activities
    FOR SELECT TO authenticated
    USING (
        upline_uin IN (
            SELECT uin FROM public.profiles 
            WHERE id = auth.uid()
        )
    );

CREATE POLICY "System can manage affiliate activities" ON public.affiliate_activities
    FOR ALL TO service_role
    USING (true);

-- Helper functions

-- Function to get affiliate stats for a UIN
CREATE OR REPLACE FUNCTION get_affiliate_stats(target_uin TEXT)
RETURNS TABLE (
    total_clicks BIGINT,
    total_signups BIGINT,
    conversion_rate DECIMAL,
    recent_activities JSONB
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COALESCE(SUM(als.total_clicks), 0) as total_clicks,
        COALESCE(SUM(als.total_signups), 0) as total_signups,
        CASE 
            WHEN COALESCE(SUM(als.total_clicks), 0) > 0 
            THEN ROUND((COALESCE(SUM(als.total_signups), 0)::DECIMAL / COALESCE(SUM(als.total_clicks), 1)::DECIMAL) * 100, 2)
            ELSE 0.00
        END as conversion_rate,
        COALESCE(
            (
                SELECT jsonb_agg(
                    jsonb_build_object(
                        'date', aa.created_at,
                        'type', aa.activity_type,
                        'userAgent', aa.user_agent,
                        'email', aa.user_email
                    )
                    ORDER BY aa.created_at DESC
                )
                FROM public.affiliate_activities aa
                WHERE aa.upline_uin = target_uin
                LIMIT 20
            ),
            '[]'::jsonb
        ) as recent_activities
    FROM public.affiliate_link_stats als
    WHERE als.upline_uin = target_uin;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to track affiliate activity
CREATE OR REPLACE FUNCTION track_affiliate_activity(
    p_affiliate_code TEXT,
    p_upline_uin TEXT,
    p_activity_type TEXT,
    p_user_email TEXT DEFAULT NULL,
    p_new_user_uin TEXT DEFAULT NULL,
    p_user_agent TEXT DEFAULT NULL,
    p_ip_address INET DEFAULT NULL,
    p_metadata JSONB DEFAULT '{}'
)
RETURNS BOOLEAN AS $$
DECLARE
    v_success BOOLEAN := false;
BEGIN
    -- Insert activity record
    INSERT INTO public.affiliate_activities (
        affiliate_code,
        upline_uin,
        activity_type,
        user_email,
        new_user_uin,
        user_agent,
        ip_address,
        metadata
    ) VALUES (
        p_affiliate_code,
        p_upline_uin,
        p_activity_type,
        p_user_email,
        p_new_user_uin,
        p_user_agent,
        p_ip_address,
        p_metadata
    );
    
    -- Update or insert stats
    INSERT INTO public.affiliate_link_stats (
        affiliate_code,
        upline_uin,
        total_clicks,
        total_signups
    ) VALUES (
        p_affiliate_code,
        p_upline_uin,
        CASE WHEN p_activity_type = 'click' THEN 1 ELSE 0 END,
        CASE WHEN p_activity_type = 'signup' THEN 1 ELSE 0 END
    )
    ON CONFLICT (affiliate_code, upline_uin)
    DO UPDATE SET
        total_clicks = public.affiliate_link_stats.total_clicks + 
            CASE WHEN p_activity_type = 'click' THEN 1 ELSE 0 END,
        total_signups = public.affiliate_link_stats.total_signups + 
            CASE WHEN p_activity_type = 'signup' THEN 1 ELSE 0 END,
        conversion_rate = CASE 
            WHEN (public.affiliate_link_stats.total_clicks + 
                  CASE WHEN p_activity_type = 'click' THEN 1 ELSE 0 END) > 0
            THEN ROUND(
                ((public.affiliate_link_stats.total_signups + 
                  CASE WHEN p_activity_type = 'signup' THEN 1 ELSE 0 END)::DECIMAL / 
                 (public.affiliate_link_stats.total_clicks + 
                  CASE WHEN p_activity_type = 'click' THEN 1 ELSE 0 END)::DECIMAL) * 100, 2
            )
            ELSE 0.00
        END,
        updated_at = NOW();
    
    v_success := true;
    RETURN v_success;
    
EXCEPTION
    WHEN OTHERS THEN
        RAISE LOG 'Error tracking affiliate activity: %', SQLERRM;
        RETURN false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to validate affiliate link
CREATE OR REPLACE FUNCTION validate_affiliate_link(
    p_affiliate_code TEXT,
    p_upline_uin TEXT
)
RETURNS TABLE (
    is_valid BOOLEAN,
    upline_uin TEXT,
    error_message TEXT
) AS $$
DECLARE
    v_upline_exists BOOLEAN := false;
BEGIN
    -- Check if upline UIN exists and is active
    SELECT EXISTS(
        SELECT 1 FROM public.profiles 
        WHERE uin = p_upline_uin 
        AND is_active = true
    ) INTO v_upline_exists;
    
    IF NOT v_upline_exists THEN
        RETURN QUERY SELECT false, NULL::TEXT, 'Invalid or inactive upline UIN';
        RETURN;
    END IF;
    
    -- Affiliate link is valid
    RETURN QUERY SELECT true, p_upline_uin, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comments
COMMENT ON TABLE public.short_urls IS 'Stores shortened URLs for affiliate links and general use';
COMMENT ON TABLE public.url_clicks IS 'Tracks clicks on shortened URLs';
COMMENT ON TABLE public.affiliate_link_stats IS 'Aggregated statistics for affiliate links';
COMMENT ON TABLE public.affiliate_activities IS 'Individual affiliate activities and events';

COMMENT ON FUNCTION get_affiliate_stats(TEXT) IS 'Returns comprehensive affiliate statistics for a UIN';
COMMENT ON FUNCTION track_affiliate_activity(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INET, JSONB) IS 'Tracks affiliate activities and updates statistics';
COMMENT ON FUNCTION validate_affiliate_link(TEXT, TEXT) IS 'Validates affiliate link parameters';

-- Grant permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON public.short_urls TO authenticated;
GRANT ALL ON public.url_clicks TO authenticated;
GRANT SELECT ON public.affiliate_link_stats TO authenticated;
GRANT SELECT ON public.affiliate_activities TO authenticated;

GRANT EXECUTE ON FUNCTION get_affiliate_stats(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION track_affiliate_activity(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, INET, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION validate_affiliate_link(TEXT, TEXT) TO authenticated;