-- Enhanced MLM Schema Migration
-- This migration enhances the existing MLM system to support the new UIN-based structure
-- and QUID purse transaction system as specified in the requirements.

-- -----------------------------------------------------------------------------
-- Add new columns to profiles table for enhanced MLM functionality
-- -----------------------------------------------------------------------------

-- Add MLM-specific fields to profiles table
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS mlm_level INTEGER DEFAULT 1;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS total_earnings NUMERIC(15, 2) DEFAULT 0.00;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS direct_referrals INTEGER DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_numero_uno BOOLEAN DEFAULT FALSE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS preferred_currency TEXT DEFAULT 'USD';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone_number TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;

-- Add unique constraints
ALTER TABLE public.profiles ADD CONSTRAINT profiles_phone_number_unique UNIQUE (phone_number);

-- Add comments
COMMENT ON COLUMN public.profiles.mlm_level IS 'User level in MLM hierarchy (1 = top level)';
COMMENT ON COLUMN public.profiles.total_earnings IS 'Total MLM earnings accumulated by user';
COMMENT ON COLUMN public.profiles.direct_referrals IS 'Number of direct referrals made by user';
COMMENT ON COLUMN public.profiles.is_numero_uno IS 'Indicates if this is the NUMERO UNO (root) user';
COMMENT ON COLUMN public.profiles.preferred_currency IS 'User preferred currency for transactions';
COMMENT ON COLUMN public.profiles.phone_number IS 'User phone number (required for MLM participation)';
COMMENT ON COLUMN public.profiles.is_active IS 'Whether the user account is active';

-- -----------------------------------------------------------------------------
-- Create QUID Purse System Tables
-- -----------------------------------------------------------------------------

-- Create purses table for QUID system
CREATE TABLE IF NOT EXISTS public.purses (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    balance NUMERIC(15, 2) DEFAULT 0.00 NOT NULL,
    currency TEXT DEFAULT 'QUID' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    UNIQUE(user_id, currency)
);

COMMENT ON TABLE public.purses IS 'Digital purses for users in the QUID system';
COMMENT ON COLUMN public.purses.user_id IS 'Reference to the user who owns this purse';
COMMENT ON COLUMN public.purses.balance IS 'Current balance in the purse';
COMMENT ON COLUMN public.purses.currency IS 'Currency type (QUID, USD, EUR, etc.)';

-- Create enhanced transactions table for QUID system
CREATE TABLE IF NOT EXISTS public.quid_transactions (
    id BIGSERIAL PRIMARY KEY,
    transaction_id TEXT UNIQUE NOT NULL,
    from_user_id UUID REFERENCES public.profiles(id),
    to_user_id UUID NOT NULL REFERENCES public.profiles(id),
    amount NUMERIC(15, 2) NOT NULL,
    currency TEXT DEFAULT 'QUID' NOT NULL,
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('payment', 'deposit', 'withdrawal', 'mlm_bonus', 'escrow', 'escrow_release')),
    status TEXT DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),
    description TEXT,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

COMMENT ON TABLE public.quid_transactions IS 'All QUID system transactions including MLM bonuses';
COMMENT ON COLUMN public.quid_transactions.transaction_id IS 'Unique transaction identifier';
COMMENT ON COLUMN public.quid_transactions.from_user_id IS 'Sender (NULL for system transactions like deposits)';
COMMENT ON COLUMN public.quid_transactions.to_user_id IS 'Recipient of the transaction';
COMMENT ON COLUMN public.quid_transactions.transaction_type IS 'Type of transaction';
COMMENT ON COLUMN public.quid_transactions.metadata IS 'Additional transaction data (MLM level, escrow info, etc.)';

-- Create escrow transactions table
CREATE TABLE IF NOT EXISTS public.escrow_transactions (
    id BIGSERIAL PRIMARY KEY,
    escrow_id TEXT UNIQUE NOT NULL,
    transaction_id BIGINT REFERENCES public.quid_transactions(id),
    from_user_id UUID NOT NULL REFERENCES public.profiles(id),
    to_user_id UUID NOT NULL REFERENCES public.profiles(id),
    amount NUMERIC(15, 2) NOT NULL,
    currency TEXT DEFAULT 'QUID' NOT NULL,
    status TEXT DEFAULT 'held' CHECK (status IN ('held', 'released', 'cancelled')),
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    released_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(escrow_id)
);

COMMENT ON TABLE public.escrow_transactions IS 'Escrow transactions for job/course payments';
COMMENT ON COLUMN public.escrow_transactions.escrow_id IS 'Unique escrow identifier';
COMMENT ON COLUMN public.escrow_transactions.status IS 'Current status of escrow transaction';

-- -----------------------------------------------------------------------------
-- Create MLM Tree Structure Table
-- -----------------------------------------------------------------------------

-- Create MLM tree relationships table for better performance
CREATE TABLE IF NOT EXISTS public.mlm_tree (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    upline_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    level INTEGER NOT NULL DEFAULT 1,
    path TEXT[], -- Array of UINs from root to this user
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    UNIQUE(user_id)
);

COMMENT ON TABLE public.mlm_tree IS 'MLM tree structure for efficient upline/downline queries';
COMMENT ON COLUMN public.mlm_tree.path IS 'Array of UINs representing path from NUMERO UNO to this user';
COMMENT ON COLUMN public.mlm_tree.level IS 'Distance from NUMERO UNO (1 = direct under NUMERO UNO)';

-- -----------------------------------------------------------------------------
-- Create Exchange Rates Table
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.exchange_rates (
    id BIGSERIAL PRIMARY KEY,
    from_currency TEXT NOT NULL,
    to_currency TEXT NOT NULL,
    rate NUMERIC(15, 8) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
    UNIQUE(from_currency, to_currency)
);

COMMENT ON TABLE public.exchange_rates IS 'Currency exchange rates for QUID system';

-- Insert default exchange rates
INSERT INTO public.exchange_rates (from_currency, to_currency, rate) VALUES
('USD', 'QUID', 1.00),
('QUID', 'USD', 1.00),
('EUR', 'QUID', 1.10),
('QUID', 'EUR', 0.91),
('GBP', 'QUID', 1.25),
('QUID', 'GBP', 0.80)
ON CONFLICT (from_currency, to_currency) DO NOTHING;

-- -----------------------------------------------------------------------------
-- Enable Row Level Security
-- -----------------------------------------------------------------------------

-- Enable RLS on new tables
ALTER TABLE public.purses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quid_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.escrow_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mlm_tree ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exchange_rates ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- Create RLS Policies
-- -----------------------------------------------------------------------------

-- Purses policies
CREATE POLICY "Users can view their own purses" ON public.purses
    FOR SELECT TO authenticated
    USING (auth.uid() = user_id);

CREATE POLICY "System can manage all purses" ON public.purses
    FOR ALL TO service_role
    USING (true);

-- QUID transactions policies
CREATE POLICY "Users can view their own transactions" ON public.quid_transactions
    FOR SELECT TO authenticated
    USING (auth.uid() = from_user_id OR auth.uid() = to_user_id);

CREATE POLICY "System can manage all transactions" ON public.quid_transactions
    FOR ALL TO service_role
    USING (true);

-- Escrow transactions policies
CREATE POLICY "Users can view their own escrow transactions" ON public.escrow_transactions
    FOR SELECT TO authenticated
    USING (auth.uid() = from_user_id OR auth.uid() = to_user_id);

CREATE POLICY "System can manage all escrow transactions" ON public.escrow_transactions
    FOR ALL TO service_role
    USING (true);

-- MLM tree policies
CREATE POLICY "Users can view MLM tree" ON public.mlm_tree
    FOR SELECT TO authenticated
    USING (true); -- Allow all authenticated users to view MLM structure

CREATE POLICY "System can manage MLM tree" ON public.mlm_tree
    FOR ALL TO service_role
    USING (true);

-- Exchange rates policies (read-only for users)
CREATE POLICY "Users can view exchange rates" ON public.exchange_rates
    FOR SELECT TO authenticated
    USING (true);

CREATE POLICY "System can manage exchange rates" ON public.exchange_rates
    FOR ALL TO service_role
    USING (true);

-- -----------------------------------------------------------------------------
-- Create Indexes for Performance
-- -----------------------------------------------------------------------------

-- Indexes for purses
CREATE INDEX IF NOT EXISTS idx_purses_user_id ON public.purses(user_id);
CREATE INDEX IF NOT EXISTS idx_purses_currency ON public.purses(currency);

-- Indexes for quid_transactions
CREATE INDEX IF NOT EXISTS idx_quid_transactions_from_user ON public.quid_transactions(from_user_id);
CREATE INDEX IF NOT EXISTS idx_quid_transactions_to_user ON public.quid_transactions(to_user_id);
CREATE INDEX IF NOT EXISTS idx_quid_transactions_type ON public.quid_transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_quid_transactions_created_at ON public.quid_transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_quid_transactions_transaction_id ON public.quid_transactions(transaction_id);

-- Indexes for escrow_transactions
CREATE INDEX IF NOT EXISTS idx_escrow_transactions_escrow_id ON public.escrow_transactions(escrow_id);
CREATE INDEX IF NOT EXISTS idx_escrow_transactions_status ON public.escrow_transactions(status);

-- Indexes for mlm_tree
CREATE INDEX IF NOT EXISTS idx_mlm_tree_user_id ON public.mlm_tree(user_id);
CREATE INDEX IF NOT EXISTS idx_mlm_tree_upline_id ON public.mlm_tree(upline_id);
CREATE INDEX IF NOT EXISTS idx_mlm_tree_level ON public.mlm_tree(level);
CREATE INDEX IF NOT EXISTS idx_mlm_tree_path ON public.mlm_tree USING GIN(path);

-- Indexes for profiles (MLM-related)
CREATE INDEX IF NOT EXISTS idx_profiles_upline_user_id ON public.profiles(upline_user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_uin ON public.profiles(uin);
CREATE INDEX IF NOT EXISTS idx_profiles_phone_number ON public.profiles(phone_number);
CREATE INDEX IF NOT EXISTS idx_profiles_is_numero_uno ON public.profiles(is_numero_uno);

-- -----------------------------------------------------------------------------
-- Create Functions for MLM Operations
-- -----------------------------------------------------------------------------

-- Function to get upline chain
CREATE OR REPLACE FUNCTION public.get_upline_chain(user_uin TEXT, max_levels INTEGER DEFAULT 4)
RETURNS TABLE(uin TEXT, level INTEGER) AS $$
DECLARE
    current_uin TEXT := user_uin;
    current_level INTEGER := 1;
BEGIN
    WHILE current_uin IS NOT NULL AND current_level <= max_levels LOOP
        -- Get the upline of current user
        SELECT p2.uin INTO current_uin
        FROM public.profiles p1
        JOIN public.profiles p2 ON p1.upline_user_id = p2.id
        WHERE p1.uin = current_uin;
        
        IF current_uin IS NOT NULL THEN
            RETURN QUERY SELECT current_uin, current_level;
            current_level := current_level + 1;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update user earnings
CREATE OR REPLACE FUNCTION public.update_user_earnings(user_uin TEXT, earnings_amount NUMERIC)
RETURNS BOOLEAN AS $$
BEGIN
    UPDATE public.profiles 
    SET total_earnings = total_earnings + earnings_amount,
        updated_at = NOW()
    WHERE uin = user_uin;
    
    RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create NUMERO UNO if not exists
CREATE OR REPLACE FUNCTION public.ensure_numero_uno_exists()
RETURNS UUID AS $$
DECLARE
    numero_uno_id UUID;
BEGIN
    -- Check if NUMERO UNO already exists
    SELECT id INTO numero_uno_id
    FROM public.profiles
    WHERE uin = '1A1' AND is_numero_uno = TRUE;
    
    IF numero_uno_id IS NULL THEN
        -- Create NUMERO UNO user (this should be done manually in production)
        RAISE EXCEPTION 'NUMERO UNO user (1A1) must be created manually';
    END IF;
    
    RETURN numero_uno_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- -----------------------------------------------------------------------------
-- Update existing functions
-- -----------------------------------------------------------------------------

-- Enhanced handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
Security DEFINER
SET search_path = public
AS $$
DECLARE
  meta_role text := new.raw_user_meta_data->>'user_type';
  upline_uin_text text := new.raw_user_meta_data->>'upline_uin';
  phone_number_text text := new.raw_user_meta_data->>'phone_number';
  upline_user_id_found uuid;
  new_uin text;
BEGIN
  -- Ensure NUMERO UNO exists
  PERFORM public.ensure_numero_uno_exists();
  
  -- Find upline user if UIN provided
  IF upline_uin_text IS NOT NULL THEN
    SELECT id INTO upline_user_id_found 
    FROM public.profiles 
    WHERE uin = upline_uin_text AND is_active = TRUE;
  END IF;
  
  -- If no valid upline found, assign to NUMERO UNO
  IF upline_user_id_found IS NULL THEN
    SELECT id INTO upline_user_id_found
    FROM public.profiles
    WHERE uin = '1A1' AND is_numero_uno = TRUE;
  END IF;
  
  -- Generate new UIN
  new_uin := public.generate_unique_uin(6);
  
  -- Create profile with enhanced MLM fields
  IF meta_role IS NOT NULL THEN
    INSERT INTO public.profiles (
      id, full_name, avatar_url, user_type, uin, upline_user_id,
      phone_number, preferred_currency, is_active
    )
    VALUES (
      new.id, 
      new.raw_user_meta_data->>'full_name', 
      new.raw_user_meta_data->>'avatar_url', 
      meta_role::user_role, 
      new_uin, 
      upline_user_id_found,
      phone_number_text,
      COALESCE(new.raw_user_meta_data->>'preferred_currency', 'USD'),
      TRUE
    );
  ELSE
    INSERT INTO public.profiles (
      id, full_name, avatar_url, uin, upline_user_id,
      phone_number, preferred_currency, is_active
    )
    VALUES (
      new.id, 
      new.raw_user_meta_data->>'full_name', 
      new.raw_user_meta_data->>'avatar_url', 
      new_uin, 
      upline_user_id_found,
      phone_number_text,
      COALESCE(new.raw_user_meta_data->>'preferred_currency', 'USD'),
      TRUE
    );
  END IF;
  
  -- Update upline's direct referrals count
  IF upline_user_id_found IS NOT NULL THEN
    UPDATE public.profiles 
    SET direct_referrals = direct_referrals + 1
    WHERE id = upline_user_id_found;
  END IF;
  
  -- Create default QUID purse
  INSERT INTO public.purses (user_id, balance, currency)
  VALUES (new.id, 0.00, 'QUID');
  
  -- Create MLM tree entry
  INSERT INTO public.mlm_tree (user_id, upline_id, level)
  SELECT 
    new.id,
    upline_user_id_found,
    COALESCE((SELECT level + 1 FROM public.mlm_tree WHERE user_id = upline_user_id_found), 1);

  RETURN new;
END;
$$;

COMMENT ON FUNCTION public.handle_new_user() IS 'Enhanced function to create user profile with MLM tree and QUID purse';