import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface ShortUrl {
  id: string
  short_code: string
  original_url: string
  created_by: string
  is_active: boolean
  expires_at: string | null
  click_count: number
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    const url = new URL(req.url)
    const shortCode = url.pathname.split('/').pop()

    if (!shortCode) {
      return new Response(
        JSON.stringify({ error: 'Short code is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    // Get the short URL record
    const { data: shortUrl, error: fetchError } = await supabaseClient
      .from('short_urls')
      .select('*')
      .eq('short_code', shortCode)
      .eq('is_active', true)
      .single()

    if (fetchError || !shortUrl) {
      return new Response(
        JSON.stringify({ error: 'Short URL not found or inactive' }),
        {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    const shortUrlData = shortUrl as ShortUrl

    // Check if URL has expired
    if (shortUrlData.expires_at && new Date(shortUrlData.expires_at) < new Date()) {
      return new Response(
        JSON.stringify({ error: 'Short URL has expired' }),
        {
          status: 410,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    // Extract user agent and IP for tracking
    const userAgent = req.headers.get('User-Agent') || 'Unknown'
    const forwardedFor = req.headers.get('X-Forwarded-For')
    const realIp = req.headers.get('X-Real-IP')
    const ipAddress = forwardedFor?.split(',')[0] || realIp || 'Unknown'
    const referrer = req.headers.get('Referer') || null

    // Track the click
    const { error: clickError } = await supabaseClient
      .from('url_clicks')
      .insert({
        short_code: shortCode,
        user_agent: userAgent,
        ip_address: ipAddress,
        referrer: referrer,
      })

    if (clickError) {
      console.error('Error tracking click:', clickError)
    }

    // Update click count
    const { error: updateError } = await supabaseClient
      .from('short_urls')
      .update({ click_count: shortUrlData.click_count + 1 })
      .eq('short_code', shortCode)

    if (updateError) {
      console.error('Error updating click count:', updateError)
    }

    // Check if this is an affiliate link and track it
    const originalUrl = new URL(shortUrlData.original_url)
    const affiliateParam = originalUrl.searchParams.get('affiliate')
    const uinParam = originalUrl.searchParams.get('uin')

    if (affiliateParam && uinParam) {
      // Track affiliate click
      const { error: affiliateError } = await supabaseClient
        .rpc('track_affiliate_activity', {
          p_affiliate_code: affiliateParam,
          p_upline_uin: uinParam,
          p_activity_type: 'click',
          p_user_agent: userAgent,
          p_ip_address: ipAddress,
          p_metadata: {
            short_code: shortCode,
            referrer: referrer,
            timestamp: new Date().toISOString()
          }
        })

      if (affiliateError) {
        console.error('Error tracking affiliate click:', affiliateError)
      }
    }

    // Return redirect response
    return new Response(null, {
      status: 302,
      headers: {
        ...corsHeaders,
        'Location': shortUrlData.original_url,
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    })

  } catch (error) {
    console.error('Error in url-redirect function:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})

/* To invoke locally:

  1. Run `supabase start` (see: https://supabase.com/docs/reference/cli/supabase-start)
  2. Make an HTTP request:

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/url-redirect/abc123' \
    --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' \
    --header 'Content-Type: application/json'

*/