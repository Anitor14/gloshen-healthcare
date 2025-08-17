import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface CreateShortUrlRequest {
  originalUrl: string
  customCode?: string
  expiresAt?: string
}

interface ShortUrlResponse {
  id: string
  shortCode: string
  originalUrl: string
  shortUrl: string
  clickCount: number
  createdAt: string
  expiresAt?: string
}

interface UrlStatsResponse {
  shortCode: string
  originalUrl: string
  clickCount: number
  createdAt: string
  recentClicks: Array<{
    clickedAt: string
    userAgent: string
    ipAddress: string
    referrer?: string
  }>
}

// Generate a random short code
function generateShortCode(length: number = 6): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

// Validate URL format
function isValidUrl(url: string): boolean {
  try {
    const urlObj = new URL(url)
    return urlObj.protocol === 'http:' || urlObj.protocol === 'https:'
  } catch {
    return false
  }
}

// Get base URL for short URLs
function getBaseUrl(): string {
  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
  return `${supabaseUrl}/functions/v1/url-redirect`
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
    const path = url.pathname

    // GET /url-shortener/{shortCode}/stats - Get URL statistics
    if (req.method === 'GET' && path.includes('/stats')) {
      const shortCode = path.split('/').slice(-2)[0] // Get shortCode before /stats
      
      if (!shortCode) {
        return new Response(
          JSON.stringify({ error: 'Short code is required' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        )
      }

      // Get URL data
      const { data: shortUrl, error: urlError } = await supabaseClient
        .from('short_urls')
        .select('*')
        .eq('short_code', shortCode)
        .single()

      if (urlError || !shortUrl) {
        return new Response(
          JSON.stringify({ error: 'Short URL not found' }),
          {
            status: 404,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        )
      }

      // Get recent clicks
      const { data: clicks, error: clicksError } = await supabaseClient
        .from('url_clicks')
        .select('clicked_at, user_agent, ip_address, referrer')
        .eq('short_code', shortCode)
        .order('clicked_at', { ascending: false })
        .limit(20)

      const stats: UrlStatsResponse = {
        shortCode: shortUrl.short_code,
        originalUrl: shortUrl.original_url,
        clickCount: shortUrl.click_count,
        createdAt: shortUrl.created_at,
        recentClicks: clicks || []
      }

      return new Response(
        JSON.stringify(stats),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    // GET /url-shortener - Get user's URLs
    if (req.method === 'GET') {
      const { data: { user } } = await supabaseClient.auth.getUser()
      
      if (!user) {
        return new Response(
          JSON.stringify({ error: 'Unauthorized' }),
          {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        )
      }

      const { data: urls, error } = await supabaseClient
        .from('short_urls')
        .select('*')
        .eq('created_by', user.id)
        .order('created_at', { ascending: false })

      if (error) {
        return new Response(
          JSON.stringify({ error: 'Failed to fetch URLs' }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        )
      }

      const baseUrl = getBaseUrl()
      const response = urls.map(url => ({
        id: url.id,
        shortCode: url.short_code,
        originalUrl: url.original_url,
        shortUrl: `${baseUrl}/${url.short_code}`,
        clickCount: url.click_count,
        createdAt: url.created_at,
        expiresAt: url.expires_at
      }))

      return new Response(
        JSON.stringify(response),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    // POST /url-shortener - Create short URL
    if (req.method === 'POST') {
      const { data: { user } } = await supabaseClient.auth.getUser()
      
      if (!user) {
        return new Response(
          JSON.stringify({ error: 'Unauthorized' }),
          {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        )
      }

      const body: CreateShortUrlRequest = await req.json()
      const { originalUrl, customCode, expiresAt } = body

      // Validate input
      if (!originalUrl || !isValidUrl(originalUrl)) {
        return new Response(
          JSON.stringify({ error: 'Valid original URL is required' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        )
      }

      // Generate or use custom short code
      let shortCode = customCode
      if (!shortCode) {
        // Generate unique short code
        let attempts = 0
        do {
          shortCode = generateShortCode()
          const { data: existing } = await supabaseClient
            .from('short_urls')
            .select('short_code')
            .eq('short_code', shortCode)
            .single()
          
          if (!existing) break
          attempts++
        } while (attempts < 10)

        if (attempts >= 10) {
          return new Response(
            JSON.stringify({ error: 'Failed to generate unique short code' }),
            {
              status: 500,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          )
        }
      } else {
        // Check if custom code is available
        const { data: existing } = await supabaseClient
          .from('short_urls')
          .select('short_code')
          .eq('short_code', customCode)
          .single()

        if (existing) {
          return new Response(
            JSON.stringify({ error: 'Custom short code already exists' }),
            {
              status: 409,
              headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
          )
        }
      }

      // Create short URL record
      const { data: newUrl, error: createError } = await supabaseClient
        .from('short_urls')
        .insert({
          short_code: shortCode,
          original_url: originalUrl,
          created_by: user.id,
          expires_at: expiresAt || null
        })
        .select()
        .single()

      if (createError) {
        console.error('Error creating short URL:', createError)
        return new Response(
          JSON.stringify({ error: 'Failed to create short URL' }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        )
      }

      const baseUrl = getBaseUrl()
      const response: ShortUrlResponse = {
        id: newUrl.id,
        shortCode: newUrl.short_code,
        originalUrl: newUrl.original_url,
        shortUrl: `${baseUrl}/${newUrl.short_code}`,
        clickCount: newUrl.click_count,
        createdAt: newUrl.created_at,
        expiresAt: newUrl.expires_at
      }

      return new Response(
        JSON.stringify(response),
        {
          status: 201,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    // DELETE /url-shortener/{shortCode} - Deactivate URL
    if (req.method === 'DELETE') {
      const { data: { user } } = await supabaseClient.auth.getUser()
      
      if (!user) {
        return new Response(
          JSON.stringify({ error: 'Unauthorized' }),
          {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        )
      }

      const shortCode = path.split('/').pop()
      
      if (!shortCode) {
        return new Response(
          JSON.stringify({ error: 'Short code is required' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        )
      }

      const { error: deleteError } = await supabaseClient
        .from('short_urls')
        .update({ is_active: false })
        .eq('short_code', shortCode)
        .eq('created_by', user.id)

      if (deleteError) {
        return new Response(
          JSON.stringify({ error: 'Failed to deactivate URL' }),
          {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        )
      }

      return new Response(
        JSON.stringify({ message: 'URL deactivated successfully' }),
        {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )

  } catch (error) {
    console.error('Error in url-shortener function:', error)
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

  curl -i --location --request POST 'http://127.0.0.1:54321/functions/v1/url-shortener' \
    --header 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' \
    --header 'Content-Type: application/json' \
    --data '{
      "originalUrl": "https://example.com",
      "customCode": "example"
    }'

*/