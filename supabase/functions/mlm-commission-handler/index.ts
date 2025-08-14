import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

// Define commission rates and the base amount for calculation.
// These could be moved to environment variables for more flexibility.
const L1_RATE = 0.25
const L2_RATE = 0.10
const L3_RATE = 0.05
const SIGNUP_COMMISSION_BASE = 10.00 // Assuming a $10 base value per signup

// This is the main handler for the Supabase Edge Function.
// It will be triggered by a Supabase Database Webhook on new user creation.
serve(async (req) => {
  // 1. Set up CORS headers for potential browser invocation and handle preflight requests.
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  }
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // 2. Extract the new user record from the webhook payload.
    const { record: newUser } = await req.json()
    if (!newUser || !newUser.id) {
      throw new Error('Invalid webhook payload: missing record or record.id')
    }
    const newUserId = newUser.id

    // 3. Initialize the Supabase admin client.
    // This client uses the service role key to bypass RLS for administrative tasks.
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // 4. Retrieve the new user's profile to find their upline.
    // The 'handle_new_user' trigger should have already created this profile.
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('upline_user_id')
      .eq('id', newUserId)
      .single()

    if (profileError) throw profileError
    if (!profile) throw new Error(`Profile not found for user ${newUserId}`)

    // If the user has no upline, there are no commissions to process.
    if (!profile.upline_user_id) {
      return new Response(
        JSON.stringify({ message: 'User has no upline. No commissions processed.' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      )
    }

    // 5. Traverse up the MLM tree (max 3 levels) and prepare commission transactions.
    let currentUplineId = profile.upline_user_id
    const commissionsToInsert = []

    for (let level = 1; level <= 3; level++) {
      if (!currentUplineId) break // Stop if we reach the top of the hierarchy

      let commissionAmount = 0
      if (level === 1) commissionAmount = SIGNUP_COMMISSION_BASE * L1_RATE
      if (level === 2) commissionAmount = SIGNUP_COMMISSION_BASE * L2_RATE
      if (level === 3) commissionAmount = SIGNUP_COMMISSION_BASE * L3_RATE

      // Add the commission transaction to our list.
      commissionsToInsert.push({
        user_id: currentUplineId, // The user receiving the commission
        type: 'mlm_commission',
        amount: commissionAmount,
        source_user_id: newUserId, // The new user who triggered the commissions
        level: level,
      })

      // Find the next upline in the chain for the next iteration.
      const { data: nextUplineProfile } = await supabaseAdmin
        .from('profiles')
        .select('upline_user_id')
        .eq('id', currentUplineId)
        .single()

      currentUplineId = nextUplineProfile ? nextUplineProfile.upline_user_id : null
    }

    // 6. Atomically insert all calculated commissions into the 'transactions' table.
    if (commissionsToInsert.length > 0) {
      const { error: insertError } = await supabaseAdmin
        .from('transactions')
        .insert(commissionsToInsert)

      if (insertError) throw insertError
    }

    // 7. Return a success response.
    return new Response(
      JSON.stringify({ message: `Successfully processed ${commissionsToInsert.length} commission(s).` }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    )

  } catch (error) {
    // 8. Return an error response if anything goes wrong.
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    )
  }
})
