import { mlmService } from './mlmService';
import { uinSystem } from './mlm/uinSystem';
import { toast } from 'sonner';

export interface AffiliateLink {
  url: string;
  uin: string;
  shortCode?: string;
  createdAt: string;
  clickCount?: number;
}

export interface AffiliateStats {
  totalClicks: number;
  totalSignups: number;
  totalCommissions: number;
  conversionRate: number;
  recentSignups: Array<{
    name: string;
    email: string;
    signupDate: string;
    uin: string;
  }>;
}

class AffiliateLinkService {
  private baseUrl: string;
  private linkStats: Map<string, { clicks: number; signups: string[] }> = new Map();

  constructor() {
    this.baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://glohsen.com';
    this.loadStatsFromStorage();
  }

  /**
   * Generate affiliate link for a user
   */
  generateAffiliateLink(uin: string): AffiliateLink {
    const user = uinSystem.getUserByUIN(uin);
    if (!user) {
      throw new Error('User not found');
    }

    const url = `${this.baseUrl}/signup?affiliate=${uin}&uin=${uin}`;
    const shortCode = this.generateShortCode(uin);
    
    const affiliateLink: AffiliateLink = {
      url,
      uin,
      shortCode,
      createdAt: new Date().toISOString(),
      clickCount: this.getClickCount(uin)
    };

    return affiliateLink;
  }

  /**
   * Generate short code for easier sharing
   */
  private generateShortCode(uin: string): string {
    // Create a short, memorable code based on UIN
    const hash = this.simpleHash(uin);
    return `GL${hash}`;
  }

  /**
   * Simple hash function for generating short codes
   */
  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36).substring(0, 4).toUpperCase();
  }

  /**
   * Track affiliate link click
   */
  trackClick(uin: string): void {
    const stats = this.linkStats.get(uin) || { clicks: 0, signups: [] };
    stats.clicks += 1;
    this.linkStats.set(uin, stats);
    this.saveStatsToStorage();
  }

  /**
   * Track successful signup from affiliate link
   */
  trackSignup(referrerUIN: string, newUserUIN: string): void {
    const stats = this.linkStats.get(referrerUIN) || { clicks: 0, signups: [] };
    stats.signups.push(newUserUIN);
    this.linkStats.set(referrerUIN, stats);
    this.saveStatsToStorage();
  }

  /**
   * Get click count for a UIN
   */
  getClickCount(uin: string): number {
    return this.linkStats.get(uin)?.clicks || 0;
  }

  /**
   * Get signup count for a UIN
   */
  getSignupCount(uin: string): number {
    return this.linkStats.get(uin)?.signups.length || 0;
  }

  /**
   * Get comprehensive affiliate stats for a user
   */
  async getAffiliateStats(uin: string): Promise<AffiliateStats> {
    const user = uinSystem.getUserByUIN(uin);
    if (!user) {
      throw new Error('User not found');
    }

    const stats = this.linkStats.get(uin) || { clicks: 0, signups: [] };
    const totalClicks = stats.clicks;
    const totalSignups = stats.signups.length;
    const conversionRate = totalClicks > 0 ? (totalSignups / totalClicks) * 100 : 0;

    // Get recent signups with details
    const recentSignups = stats.signups.slice(-10).map(signupUIN => {
      const signupUser = uinSystem.getUserByUIN(signupUIN);
      return {
        name: signupUser ? `${signupUser.firstName} ${signupUser.lastName}` : 'Unknown',
        email: signupUser?.email || 'Unknown',
        signupDate: signupUser?.registrationDate || new Date().toISOString(),
        uin: signupUIN
      };
    });

    // Calculate total commissions (this would typically come from the database)
    const totalCommissions = user.mlmBonusEarnings || 0;

    return {
      totalClicks,
      totalSignups,
      totalCommissions,
      conversionRate,
      recentSignups
    };
  }

  /**
   * Validate affiliate link parameters
   */
  validateAffiliateLink(affiliateParam: string, uinParam: string): {
    valid: boolean;
    uplineUIN?: string;
    error?: string;
  } {
    // Check if affiliate param matches UIN param
    if (affiliateParam !== uinParam) {
      return {
        valid: false,
        error: 'Invalid affiliate link format'
      };
    }

    // Check if UIN exists and user is active
    const user = uinSystem.getUserByUIN(uinParam);
    if (!user) {
      return {
        valid: false,
        error: 'Affiliate user not found'
      };
    }

    if (!user.isActive) {
      return {
        valid: false,
        error: 'Affiliate user is not active'
      };
    }

    // Track the click
    this.trackClick(uinParam);

    return {
      valid: true,
      uplineUIN: uinParam
    };
  }

  /**
   * Copy affiliate link to clipboard
   */
  async copyToClipboard(uin: string): Promise<boolean> {
    try {
      const affiliateLink = this.generateAffiliateLink(uin);
      await navigator.clipboard.writeText(affiliateLink.url);
      toast.success('Affiliate link copied to clipboard!');
      return true;
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      toast.error('Failed to copy link to clipboard');
      return false;
    }
  }

  /**
   * Share affiliate link via Web Share API or fallback
   */
  async shareAffiliateLink(uin: string): Promise<boolean> {
    try {
      const user = uinSystem.getUserByUIN(uin);
      const affiliateLink = this.generateAffiliateLink(uin);
      
      const shareData = {
        title: 'Join Glohsen - Medical Education Platform',
        text: `${user?.firstName} invited you to join Glohsen! Sign up using this link and start your medical education journey.`,
        url: affiliateLink.url
      };

      if (navigator.share && navigator.canShare(shareData)) {
        await navigator.share(shareData);
        return true;
      } else {
        // Fallback to copying to clipboard
        return await this.copyToClipboard(uin);
      }
    } catch (error) {
      console.error('Failed to share affiliate link:', error);
      toast.error('Failed to share affiliate link');
      return false;
    }
  }

  /**
   * Generate QR code data URL for affiliate link
   */
  generateQRCodeData(uin: string): string {
    const affiliateLink = this.generateAffiliateLink(uin);
    // This would typically use a QR code library
    // For now, return a placeholder data URL
    return `data:image/svg+xml,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
        <rect width="200" height="200" fill="white"/>
        <text x="100" y="100" text-anchor="middle" font-family="Arial" font-size="12" fill="black">
          QR Code for ${uin}
        </text>
        <text x="100" y="120" text-anchor="middle" font-family="Arial" font-size="8" fill="gray">
          ${affiliateLink.shortCode}
        </text>
      </svg>
    `)}`;
  }

  /**
   * Get top performing affiliates (for admin/leaderboard)
   */
  getTopAffiliates(limit: number = 10): Array<{
    uin: string;
    name: string;
    signups: number;
    clicks: number;
    conversionRate: number;
  }> {
    const affiliates: Array<{
      uin: string;
      name: string;
      signups: number;
      clicks: number;
      conversionRate: number;
    }> = [];

    for (const [uin, stats] of this.linkStats) {
      const user = uinSystem.getUserByUIN(uin);
      if (user) {
        const signups = stats.signups.length;
        const clicks = stats.clicks;
        const conversionRate = clicks > 0 ? (signups / clicks) * 100 : 0;

        affiliates.push({
          uin,
          name: `${user.firstName} ${user.lastName}`,
          signups,
          clicks,
          conversionRate
        });
      }
    }

    return affiliates
      .sort((a, b) => b.signups - a.signups)
      .slice(0, limit);
  }

  /**
   * Save stats to localStorage
   */
  private saveStatsToStorage(): void {
    try {
      const statsObject = Object.fromEntries(this.linkStats);
      localStorage.setItem('affiliateStats', JSON.stringify(statsObject));
    } catch (error) {
      console.error('Failed to save affiliate stats:', error);
    }
  }

  /**
   * Load stats from localStorage
   */
  private loadStatsFromStorage(): void {
    try {
      const saved = localStorage.getItem('affiliateStats');
      if (saved) {
        const statsObject = JSON.parse(saved);
        this.linkStats = new Map(Object.entries(statsObject));
      }
    } catch (error) {
      console.error('Failed to load affiliate stats:', error);
    }
  }

  /**
   * Clear all affiliate stats (for testing/admin)
   */
  clearStats(): void {
    this.linkStats.clear();
    localStorage.removeItem('affiliateStats');
  }
}

export const affiliateLinkService = new AffiliateLinkService();
export default affiliateLinkService;