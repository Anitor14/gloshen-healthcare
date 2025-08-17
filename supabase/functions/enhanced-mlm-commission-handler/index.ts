import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

/**
 * Enhanced MLM Commission Handler
 * 
 * Implements the exact MLM bonus distribution as specified:
 * - Total 1.25% of transaction amount
 * - 0.25% to each of 4 uplines (if they exist)
 * - Remaining amount goes to NUMERO UNO (1A1)
 * 
 * This function is triggered by QUID transactions and distributes MLM bonuses
 * according to the pyramid structure requirements.
 */

// MLM Configuration
const TOTAL_MLM_PERCENTAGE = 0.0125; // 1.25% total
const UPLINE_PERCENTAGE = 0.0025; // 0.25% per upline
const MAX_UPLINE_LEVELS = 4; // Maximum 4 upline levels
const NUMERO_UNO_UIN = '1A1'; // The root user UIN

interface MLMBonusCalculation {
  recipientUIN: string;
  recipientId: string;
  amount: number;
  level: number;
  isNumeroUno: boolean;
}

interface TransactionPayload {
  record: {
    id: string;
    to_user_id: string;
    amount: number;
    currency: string;
    transaction_type: string;
    transaction_id: string;
  };
}

serve(async (req) => {
  // CORS headers
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Parse the webhook payload
    const payload: TransactionPayload = await req.json();
    const { record: transaction } = payload;

    if (!transaction || !transaction.id) {
      throw new Error('Invalid webhook payload: missing transaction record');
    }

    // Only process certain transaction types for MLM bonuses
    const eligibleTypes = ['payment', 'deposit', 'escrow_release'];
    if (!eligibleTypes.includes(transaction.transaction_type)) {
      return new Response(
        JSON.stringify({ message: 'Transaction type not eligible for MLM bonuses' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    // Initialize Supabase admin client
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get the recipient's profile and UIN
    const { data: recipientProfile, error: recipientError } = await supabaseAdmin
      .from('profiles')
      .select('id, uin, upline_user_id')
      .eq('id', transaction.to_user_id)
      .single();

    if (recipientError || !recipientProfile) {
      throw new Error(`Recipient profile not found: ${recipientError?.message}`);
    }

    // Calculate total MLM bonus amount
    const totalMLMBonus = transaction.amount * TOTAL_MLM_PERCENTAGE;
    const bonusPerUpline = transaction.amount * UPLINE_PERCENTAGE;

    // Get upline chain using the database function
    const { data: uplineChain, error: uplineError } = await supabaseAdmin
      .rpc('get_upline_chain', {
        user_uin: recipientProfile.uin,
        max_levels: MAX_UPLINE_LEVELS
      });

    if (uplineError) {
      console.error('Error getting upline chain:', uplineError);
      // Continue with empty upline chain
    }

    // Calculate MLM bonuses
    const bonuses: MLMBonusCalculation[] = [];
    let totalDistributed = 0;

    // Get NUMERO UNO profile
    const { data: numeroUnoProfile, error: numeroUnoError } = await supabaseAdmin
      .from('profiles')
      .select('id, uin')
      .eq('uin', NUMERO_UNO_UIN)
      .eq('is_numero_uno', true)
      .single();

    if (numeroUnoError || !numeroUnoProfile) {
      throw new Error('NUMERO UNO profile not found');
    }

    // Distribute bonuses to uplines
    if (uplineChain && uplineChain.length > 0) {
      for (let i = 0; i < Math.min(MAX_UPLINE_LEVELS, uplineChain.length); i++) {
        const uplineUIN = uplineChain[i].uin;
        
        // Get upline profile
        const { data: uplineProfile, error: uplineProfileError } = await supabaseAdmin
          .from('profiles')
          .select('id, uin, is_numero_uno')
          .eq('uin', uplineUIN)
          .single();

        if (uplineProfileError || !uplineProfile) {
          console.error(`Upline profile not found for UIN: ${uplineUIN}`);
          continue;
        }

        // Skip if this upline is NUMERO UNO (will be handled separately)
        if (uplineProfile.is_numero_uno) {
          continue;
        }

        bonuses.push({
          recipientUIN: uplineProfile.uin,
          recipientId: uplineProfile.id,
          amount: bonusPerUpline,
          level: i + 1,
          isNumeroUno: false
        });

        totalDistributed += bonusPerUpline;
      }
    }

    // Calculate remaining amount for NUMERO UNO
    const remainingForNumeroUno = totalMLMBonus - totalDistributed;

    // Check if NUMERO UNO is also in the upline chain
    const numeroUnoInUpline = uplineChain?.some(u => u.uin === NUMERO_UNO_UIN);
    let numeroUnoTotalBonus = remainingForNumeroUno;

    if (numeroUnoInUpline) {
      // NUMERO UNO gets both upline bonus and remaining bonus
      numeroUnoTotalBonus += bonusPerUpline;
    }

    // Add NUMERO UNO bonus (always gets at least the remaining amount)
    if (numeroUnoTotalBonus > 0) {
      bonuses.push({
        recipientUIN: numeroUnoProfile.uin,
        recipientId: numeroUnoProfile.id,
        amount: numeroUnoTotalBonus,
        level: 0, // Special level for NUMERO UNO
        isNumeroUno: true
      });
    }

    // Process bonus transactions
    const bonusTransactions = [];
    const purseUpdates = [];

    for (const bonus of bonuses) {
      // Create bonus transaction record
      const bonusTransactionId = `mlm_${transaction.transaction_id}_${bonus.recipientUIN}_${Date.now()}`;
      
      bonusTransactions.push({
        transaction_id: bonusTransactionId,
        from_user_id: null, // System transaction
        to_user_id: bonus.recipientId,
        amount: bonus.amount,
        currency: transaction.currency,
        transaction_type: 'mlm_bonus',
        status: 'completed',
        description: `MLM Bonus ${bonus.isNumeroUno ? '(NUMERO UNO)' : `Level ${bonus.level}`} from transaction ${transaction.transaction_id}`,
        metadata: {
          source_transaction_id: transaction.transaction_id,
          mlm_level: bonus.level,
          is_numero_uno: bonus.isNumeroUno,
          original_amount: transaction.amount,
          bonus_percentage: bonus.isNumeroUno ? 
            ((bonus.amount / transaction.amount) * 100).toFixed(4) + '%' : '0.25%'
        }
      });

      // Prepare purse balance update
      purseUpdates.push({
        user_id: bonus.recipientId,
        amount: bonus.amount,
        currency: transaction.currency
      });
    }

    // Insert bonus transactions atomically
    if (bonusTransactions.length > 0) {
      const { error: transactionError } = await supabaseAdmin
        .from('quid_transactions')
        .insert(bonusTransactions);

      if (transactionError) {
        throw new Error(`Failed to insert bonus transactions: ${transactionError.message}`);
      }

      // Update purse balances
      for (const update of purseUpdates) {
        const { error: purseError } = await supabaseAdmin
          .rpc('update_purse_balance', {
            p_user_id: update.user_id,
            p_amount: update.amount,
            p_currency: update.currency
          });

        if (purseError) {
          console.error(`Failed to update purse for user ${update.user_id}:`, purseError);
        }

        // Update user earnings in profiles table
        const { error: earningsError } = await supabaseAdmin
          .rpc('update_user_earnings', {
            user_uin: bonuses.find(b => b.recipientId === update.user_id)?.recipientUIN,
            earnings_amount: update.amount
          });

        if (earningsError) {
          console.error(`Failed to update earnings for user ${update.user_id}:`, earningsError);
        }
      }
    }

    // Return success response
    return new Response(
      JSON.stringify({
        message: `Successfully processed ${bonuses.length} MLM bonus(es)`,
        totalBonusAmount: totalMLMBonus,
        bonusesDistributed: bonuses.map(b => ({
          recipient: b.recipientUIN,
          amount: b.amount,
          level: b.level,
          isNumeroUno: b.isNumeroUno
        }))
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );

  } catch (error) {
    console.error('MLM Commission Handler Error:', error);
    return new Response(
      JSON.stringify({ 
        error: error.message,
        timestamp: new Date().toISOString()
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});