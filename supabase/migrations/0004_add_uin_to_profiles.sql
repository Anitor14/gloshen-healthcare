-- This script adds a unique referral code (UIN) to the profiles table,
-- which is essential for the MLM system. It also adds a 'transactions' table
-- for tracking commissions.

-- -----------------------------------------------------------------------------
-- Enable pgcrypto extension
-- -----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- Function: generate_unique_uin
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.generate_unique_uin(len integer)
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  new_uin text;
  done bool;
BEGIN
  done := false;
  WHILE NOT done LOOP
    new_uin := encode(gen_random_bytes(len), 'base64');
    new_uin := replace(new_uin, '/', '_');
    new_uin := replace(new_uin, '+', '-');
    new_uin := substr(new_uin, 1, 8);
    done := NOT exists(SELECT 1 FROM public.profiles WHERE uin = new_uin);
  END LOOP;
  RETURN new_uin;
END;
$$;
COMMENT ON FUNCTION public.generate_unique_uin(len integer) IS 'Generates a short, unique, URL-safe identifier for user referrals.';

-- -----------------------------------------------------------------------------
-- Add UIN column to profiles
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ADD COLUMN uin TEXT;
UPDATE public.profiles SET uin = public.generate_unique_uin(6) WHERE uin IS NULL;
ALTER TABLE public.profiles ALTER COLUMN uin SET NOT NULL;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_uin_key UNIQUE (uin);
COMMENT ON COLUMN public.profiles.uin IS 'Unique, shareable referral code for the MLM system.';

-- -----------------------------------------------------------------------------
-- Update handle_new_user function
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  meta_role text := new.raw_user_meta_data->>'user_type';
  upline_uin_text text := new.raw_user_meta_data->>'upline_uin';
  upline_user_id_found uuid;
BEGIN
  IF upline_uin_text IS NOT NULL THEN
    SELECT id INTO upline_user_id_found FROM public.profiles WHERE uin = upline_uin_text;
  END IF;

  IF meta_role IS NOT NULL THEN
    INSERT INTO public.profiles (id, full_name, avatar_url, user_type, uin, upline_user_id)
    VALUES (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url', meta_role::user_role, public.generate_unique_uin(6), upline_user_id_found);
  ELSE
    INSERT INTO public.profiles (id, full_name, avatar_url, uin, upline_user_id)
    VALUES (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'avatar_url', public.generate_unique_uin(6), upline_user_id_found);
  END IF;

  RETURN new;
END;
$$;
COMMENT ON FUNCTION public.handle_new_user() IS 'Creates a profile for a new user, generates their UIN, and sets their upline.';

-- -----------------------------------------------------------------------------
-- Transactions Table
-- -----------------------------------------------------------------------------
-- Create a table to log all financial transactions, including MLM commissions.
CREATE TABLE public.transactions (
    id bigserial PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES public.profiles(id),
    type text NOT NULL CHECK (type IN ('mlm_commission', 'payout', 'course_purchase')),
    amount numeric(10, 2) NOT NULL,
    source_user_id uuid REFERENCES public.profiles(id),
    level integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
COMMENT ON TABLE public.transactions IS 'Logs all financial transactions for users.';
COMMENT ON COLUMN public.transactions.user_id IS 'The user who receives the money.';
COMMENT ON COLUMN public.transactions.source_user_id IS 'The user whose action generated this transaction (e.g., the new signup).';
COMMENT ON COLUMN public.transactions.level IS 'The MLM level (1, 2, 3) for commissions.';

-- -----------------------------------------------------------------------------
-- Transactions Table Policies
-- -----------------------------------------------------------------------------
-- 1. Enable RLS for the 'transactions' table.
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- 2. Policy: Users can only view their own transactions.
CREATE POLICY "Users can view their own transactions."
ON public.transactions FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 3. Policy: No one can insert/update/delete transactions directly from the client.
-- This must be done via trusted server-side functions (e.g., Supabase Edge Functions).
-- We can enforce this by creating policies that always return false for write operations.
CREATE POLICY "Disallow all client-side inserts."
ON public.transactions FOR INSERT
TO authenticated
WITH CHECK (false);

CREATE POLICY "Disallow all client-side updates."
ON public.transactions FOR UPDATE
TO authenticated
USING (false);

CREATE POLICY "Disallow all client-side deletes."
ON public.transactions FOR DELETE
TO authenticated
USING (false);
