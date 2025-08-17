import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

interface ShortUrl {
  id: string;
  shortCode: string;
  originalUrl: string;
  createdBy: string;
  createdAt: string;
  clickCount: number;
  isActive: boolean;
  expiresAt?: string;
}

interface UrlClick {
  id: string;
  shortCode: string;
  clickedAt: string;
  userAgent?: string;
  ipAddress?: string;
  referrer?: string;
}

class URLShortenerService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = window.location.origin;
  }

  /**
   * Generate a random short code
   */
  private generateShortCode(length: number = 6): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Create a short URL
   */
  async createShortUrl(
    originalUrl: string, 
    createdBy: string, 
    customCode?: string,
    expiresAt?: Date
  ): Promise<{ shortCode: string; shortUrl: string; error?: string }> {
    try {
      let shortCode = customCode || this.generateShortCode();
      
      // Check if custom code already exists
      if (customCode) {
        const { data: existing } = await supabase
          .from('short_urls')
          .select('shortCode')
          .eq('shortCode', customCode)
          .eq('isActive', true)
          .single();
        
        if (existing) {
          return { 
            shortCode: '', 
            shortUrl: '', 
            error: 'Custom code already exists' 
          };
        }
      } else {
        // Generate unique code
        let attempts = 0;
        while (attempts < 10) {
          const { data: existing } = await supabase
            .from('short_urls')
            .select('shortCode')
            .eq('shortCode', shortCode)
            .eq('isActive', true)
            .single();
          
          if (!existing) break;
          
          shortCode = this.generateShortCode();
          attempts++;
        }
        
        if (attempts >= 10) {
          return { 
            shortCode: '', 
            shortUrl: '', 
            error: 'Failed to generate unique code' 
          };
        }
      }

      // Insert short URL
      const { data, error } = await supabase
        .from('short_urls')
        .insert({
          shortCode,
          originalUrl,
          createdBy,
          clickCount: 0,
          isActive: true,
          expiresAt: expiresAt?.toISOString()
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating short URL:', error);
        return { 
          shortCode: '', 
          shortUrl: '', 
          error: 'Failed to create short URL' 
        };
      }

      const shortUrl = `${this.baseUrl}/s/${shortCode}`;
      return { shortCode, shortUrl };
    } catch (error) {
      console.error('Error in createShortUrl:', error);
      return { 
        shortCode: '', 
        shortUrl: '', 
        error: 'Unexpected error occurred' 
      };
    }
  }

  /**
   * Get original URL by short code
   */
  async getOriginalUrl(shortCode: string): Promise<{ originalUrl?: string; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('short_urls')
        .select('*')
        .eq('shortCode', shortCode)
        .eq('isActive', true)
        .single();

      if (error || !data) {
        return { error: 'Short URL not found' };
      }

      // Check if expired
      if (data.expiresAt && new Date(data.expiresAt) < new Date()) {
        return { error: 'Short URL has expired' };
      }

      return { originalUrl: data.originalUrl };
    } catch (error) {
      console.error('Error getting original URL:', error);
      return { error: 'Failed to resolve short URL' };
    }
  }

  /**
   * Track a click on a short URL
   */
  async trackClick(
    shortCode: string, 
    userAgent?: string, 
    ipAddress?: string, 
    referrer?: string
  ): Promise<{ success: boolean; originalUrl?: string; error?: string }> {
    try {
      // Get the short URL data
      const { data: shortUrl, error: fetchError } = await supabase
        .from('short_urls')
        .select('*')
        .eq('shortCode', shortCode)
        .eq('isActive', true)
        .single();

      if (fetchError || !shortUrl) {
        return { success: false, error: 'Short URL not found' };
      }

      // Check if expired
      if (shortUrl.expiresAt && new Date(shortUrl.expiresAt) < new Date()) {
        return { success: false, error: 'Short URL has expired' };
      }

      // Record the click
      const { error: clickError } = await supabase
        .from('url_clicks')
        .insert({
          shortCode,
          userAgent,
          ipAddress,
          referrer
        });

      if (clickError) {
        console.error('Error recording click:', clickError);
      }

      // Increment click count
      const { error: updateError } = await supabase
        .from('short_urls')
        .update({ 
          clickCount: shortUrl.clickCount + 1 
        })
        .eq('shortCode', shortCode);

      if (updateError) {
        console.error('Error updating click count:', updateError);
      }

      return { 
        success: true, 
        originalUrl: shortUrl.originalUrl 
      };
    } catch (error) {
      console.error('Error tracking click:', error);
      return { 
        success: false, 
        error: 'Failed to track click' 
      };
    }
  }

  /**
   * Get URL statistics
   */
  async getUrlStats(shortCode: string): Promise<{
    shortUrl?: ShortUrl;
    recentClicks?: UrlClick[];
    error?: string;
  }> {
    try {
      // Get short URL data
      const { data: shortUrl, error: urlError } = await supabase
        .from('short_urls')
        .select('*')
        .eq('shortCode', shortCode)
        .single();

      if (urlError || !shortUrl) {
        return { error: 'Short URL not found' };
      }

      // Get recent clicks
      const { data: recentClicks, error: clicksError } = await supabase
        .from('url_clicks')
        .select('*')
        .eq('shortCode', shortCode)
        .order('clickedAt', { ascending: false })
        .limit(50);

      if (clicksError) {
        console.error('Error fetching clicks:', clicksError);
      }

      return {
        shortUrl,
        recentClicks: recentClicks || []
      };
    } catch (error) {
      console.error('Error getting URL stats:', error);
      return { error: 'Failed to get URL statistics' };
    }
  }

  /**
   * Get all URLs created by a user
   */
  async getUserUrls(userId: string): Promise<{
    urls?: ShortUrl[];
    error?: string;
  }> {
    try {
      const { data, error } = await supabase
        .from('short_urls')
        .select('*')
        .eq('createdBy', userId)
        .eq('isActive', true)
        .order('createdAt', { ascending: false });

      if (error) {
        console.error('Error fetching user URLs:', error);
        return { error: 'Failed to fetch URLs' };
      }

      return { urls: data || [] };
    } catch (error) {
      console.error('Error in getUserUrls:', error);
      return { error: 'Unexpected error occurred' };
    }
  }

  /**
   * Deactivate a short URL
   */
  async deactivateUrl(shortCode: string, userId: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const { error } = await supabase
        .from('short_urls')
        .update({ isActive: false })
        .eq('shortCode', shortCode)
        .eq('createdBy', userId);

      if (error) {
        console.error('Error deactivating URL:', error);
        return { success: false, error: 'Failed to deactivate URL' };
      }

      return { success: true };
    } catch (error) {
      console.error('Error in deactivateUrl:', error);
      return { success: false, error: 'Unexpected error occurred' };
    }
  }

  /**
   * Generate QR code data URL for a short URL
   */
  generateQRCode(shortUrl: string): string {
    // Using a simple QR code API - in production, you might want to use a more robust solution
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(shortUrl)}`;
    return qrApiUrl;
  }
}

export const urlShortenerService = new URLShortenerService();
export type { ShortUrl, UrlClick };