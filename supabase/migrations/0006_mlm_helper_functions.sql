-- MLM Helper Functions Migration
-- This migration adds essential database functions for the enhanced MLM system

-- Function to update purse balance atomically
CREATE OR REPLACE FUNCTION update_purse_balance(
    p_user_id UUID,
    p_amount DECIMAL(15,2),
    p_currency TEXT DEFAULT 'QUID'
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Insert or update purse balance
    INSERT INTO purses (user_id, currency, balance, last_updated)
    VALUES (p_user_id, p_currency, p_amount, NOW())
    ON CONFLICT (user_id, currency)
    DO UPDATE SET 
        balance = purses.balance + EXCLUDED.balance,
        last_updated = NOW();
    
    RETURN TRUE;
EXCEPTION
    WHEN OTHERS THEN
        RAISE LOG 'Error updating purse balance for user %: %', p_user_id, SQLERRM;
        RETURN FALSE;
END;
$$;

-- Function to get MLM statistics for a user
CREATE OR REPLACE FUNCTION get_mlm_stats(user_uin TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    result JSON;
    direct_count INTEGER;
    total_downlines INTEGER;
    total_earnings DECIMAL(15,2);
    mlm_level INTEGER;
BEGIN
    -- Get user's MLM level and earnings from profiles
    SELECT p.mlm_level, p.total_earnings
    INTO mlm_level, total_earnings
    FROM profiles p
    WHERE p.uin = user_uin;
    
    -- Count direct referrals
    SELECT COUNT(*)
    INTO direct_count
    FROM profiles p1
    JOIN profiles p2 ON p1.upline_user_id = p2.id
    WHERE p2.uin = user_uin AND p1.is_active = true;
    
    -- Count total downlines (recursive)
    WITH RECURSIVE downline_tree AS (
        -- Base case: direct downlines
        SELECT p1.id, p1.uin, 1 as level
        FROM profiles p1
        JOIN profiles p2 ON p1.upline_user_id = p2.id
        WHERE p2.uin = user_uin AND p1.is_active = true
        
        UNION ALL
        
        -- Recursive case: downlines of downlines
        SELECT p.id, p.uin, dt.level + 1
        FROM profiles p
        JOIN downline_tree dt ON p.upline_user_id = dt.id
        WHERE p.is_active = true AND dt.level < 10 -- Prevent infinite recursion
    )
    SELECT COUNT(*)
    INTO total_downlines
    FROM downline_tree;
    
    -- Build result JSON
    result := json_build_object(
        'uin', user_uin,
        'mlm_level', COALESCE(mlm_level, 1),
        'direct_referrals', COALESCE(direct_count, 0),
        'total_downlines', COALESCE(total_downlines, 0),
        'total_earnings', COALESCE(total_earnings, 0),
        'last_updated', NOW()
    );
    
    RETURN result;
EXCEPTION
    WHEN OTHERS THEN
        RAISE LOG 'Error getting MLM stats for user %: %', user_uin, SQLERRM;
        RETURN json_build_object('error', SQLERRM);
END;
$$;

-- Function to validate MLM tree integrity
CREATE OR REPLACE FUNCTION validate_mlm_tree()
RETURNS TABLE(
    issue_type TEXT,
    user_uin TEXT,
    description TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Check for users without NUMERO UNO in their upline chain
    RETURN QUERY
    WITH RECURSIVE upline_chain AS (
        SELECT 
            p.id,
            p.uin,
            p.upline_user_id,
            1 as level,
            ARRAY[p.uin] as path
        FROM profiles p
        WHERE p.uin != '1A1' AND p.is_active = true
        
        UNION ALL
        
        SELECT 
            uc.id,
            uc.uin,
            p.upline_user_id,
            uc.level + 1,
            uc.path || p.uin
        FROM upline_chain uc
        JOIN profiles p ON uc.upline_user_id = p.id
        WHERE uc.level < 20 AND p.uin != '1A1' -- Prevent infinite loops
    ),
    orphaned_users AS (
        SELECT DISTINCT uc.uin
        FROM upline_chain uc
        LEFT JOIN upline_chain uc2 ON uc.uin = uc2.uin AND '1A1' = ANY(uc2.path)
        WHERE uc2.uin IS NULL
    )
    SELECT 
        'ORPHANED_USER'::TEXT,
        ou.uin,
        'User is not connected to NUMERO UNO (1A1) in upline chain'::TEXT
    FROM orphaned_users ou;
    
    -- Check for circular references
    RETURN QUERY
    WITH RECURSIVE circular_check AS (
        SELECT 
            p.id,
            p.uin,
            p.upline_user_id,
            1 as level,
            ARRAY[p.id] as visited_ids
        FROM profiles p
        WHERE p.upline_user_id IS NOT NULL AND p.is_active = true
        
        UNION ALL
        
        SELECT 
            cc.id,
            cc.uin,
            p.upline_user_id,
            cc.level + 1,
            cc.visited_ids || p.id
        FROM circular_check cc
        JOIN profiles p ON cc.upline_user_id = p.id
        WHERE cc.level < 20 AND p.id != ALL(cc.visited_ids)
    )
    SELECT 
        'CIRCULAR_REFERENCE'::TEXT,
        cc.uin,
        'User has circular reference in upline chain'::TEXT
    FROM circular_check cc
    JOIN profiles p ON cc.upline_user_id = p.id
    WHERE p.id = ANY(cc.visited_ids);
    
    RETURN;
END;
$$;

-- Function to get top MLM performers
CREATE OR REPLACE FUNCTION get_top_mlm_performers(
    limit_count INTEGER DEFAULT 10,
    time_period INTERVAL DEFAULT '30 days'
)
RETURNS TABLE(
    uin TEXT,
    full_name TEXT,
    total_earnings DECIMAL(15,2),
    direct_referrals INTEGER,
    recent_earnings DECIMAL(15,2),
    mlm_level INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    WITH recent_earnings AS (
        SELECT 
            p.id,
            COALESCE(SUM(qt.amount), 0) as recent_amount
        FROM profiles p
        LEFT JOIN quid_transactions qt ON p.id = qt.to_user_id
            AND qt.transaction_type = 'mlm_bonus'
            AND qt.created_at >= NOW() - time_period
            AND qt.status = 'completed'
        GROUP BY p.id
    )
    SELECT 
        p.uin,
        p.full_name,
        COALESCE(p.total_earnings, 0),
        COALESCE(p.direct_referrals, 0),
        COALESCE(re.recent_amount, 0),
        COALESCE(p.mlm_level, 1)
    FROM profiles p
    LEFT JOIN recent_earnings re ON p.id = re.id
    WHERE p.is_active = true
    ORDER BY p.total_earnings DESC, re.recent_amount DESC
    LIMIT limit_count;
END;
$$;

-- Function to calculate MLM commission preview
CREATE OR REPLACE FUNCTION calculate_mlm_commission_preview(
    transaction_amount DECIMAL(15,2),
    recipient_uin TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    total_commission DECIMAL(15,2);
    commission_per_upline DECIMAL(15,2);
    upline_chain_result JSON;
    numero_uno_bonus DECIMAL(15,2);
    result JSON;
BEGIN
    -- Calculate commission amounts
    total_commission := transaction_amount * 0.0125; -- 1.25%
    commission_per_upline := transaction_amount * 0.0025; -- 0.25%
    
    -- Get upline chain
    SELECT json_agg(
        json_build_object(
            'uin', uin,
            'level', level,
            'commission', commission_per_upline
        )
    )
    INTO upline_chain_result
    FROM (
        SELECT uin, level
        FROM get_upline_chain(recipient_uin, 4)
        WHERE uin != '1A1'
        ORDER BY level
    ) uplines;
    
    -- Calculate NUMERO UNO bonus (remaining amount)
    numero_uno_bonus := total_commission - (
        SELECT COALESCE(COUNT(*), 0) * commission_per_upline
        FROM get_upline_chain(recipient_uin, 4)
        WHERE uin != '1A1'
    );
    
    -- Build result
    result := json_build_object(
        'transaction_amount', transaction_amount,
        'total_commission', total_commission,
        'commission_percentage', '1.25%',
        'upline_commissions', COALESCE(upline_chain_result, '[]'::json),
        'numero_uno_bonus', numero_uno_bonus,
        'recipient_gets', transaction_amount - total_commission
    );
    
    RETURN result;
EXCEPTION
    WHEN OTHERS THEN
        RETURN json_build_object('error', SQLERRM);
END;
$$;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION update_purse_balance(UUID, DECIMAL, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_mlm_stats(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION validate_mlm_tree() TO authenticated;
GRANT EXECUTE ON FUNCTION get_top_mlm_performers(INTEGER, INTERVAL) TO authenticated;
GRANT EXECUTE ON FUNCTION calculate_mlm_commission_preview(DECIMAL, TEXT) TO authenticated;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_quid_transactions_mlm_bonus 
ON quid_transactions(to_user_id, transaction_type, created_at) 
WHERE transaction_type = 'mlm_bonus';

CREATE INDEX IF NOT EXISTS idx_profiles_upline_active 
ON profiles(upline_user_id, is_active) 
WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_profiles_uin_active 
ON profiles(uin, is_active) 
WHERE is_active = true;

-- Add comments for documentation
COMMENT ON FUNCTION update_purse_balance(UUID, DECIMAL, TEXT) IS 'Atomically updates user purse balance for MLM bonuses';
COMMENT ON FUNCTION get_mlm_stats(TEXT) IS 'Returns comprehensive MLM statistics for a user by UIN';
COMMENT ON FUNCTION validate_mlm_tree() IS 'Validates MLM tree integrity and identifies issues';
COMMENT ON FUNCTION get_top_mlm_performers(INTEGER, INTERVAL) IS 'Returns top MLM performers by earnings';
COMMENT ON FUNCTION calculate_mlm_commission_preview(DECIMAL, TEXT) IS 'Calculates MLM commission preview for a transaction';