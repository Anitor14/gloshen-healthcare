import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { securityStandardsService } from '../services/securityStandardsService';
import { duplicatePreventionService } from '../services/duplicatePreventionService';
import crypto from 'crypto';

// Security middleware interfaces
export interface SecurityContext {
  request: NextRequest;
  ipAddress: string;
  userAgent: string;
  userId?: string;
  userType?: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  securityToken?: string;
  rateLimitStatus: {
    allowed: boolean;
    remaining: number;
    resetTime: number;
  };
  geolocation?: {
    country: string;
    region: string;
    city: string;
  };
}

export interface SecurityValidationResult {
  allowed: boolean;
  reason?: string;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  securityToken?: string;
  recommendations: string[];
  violations: Array<{
    rule: string;
    severity: string;
    description: string;
  }>;
}

export interface RegistrationSecurityCheck {
  email?: string;
  phoneNumber?: string;
  userType: string;
  category?: string;
  affiliateNumber?: string;
  ipAddress: string;
  userAgent: string;
}

/**
 * Enhanced Security Middleware
 * Implements comprehensive security controls for MLM registration system
 */
export class SecurityMiddleware {
  private supabase: any;
  private rateLimitCache: Map<string, { count: number; resetTime: number }> = new Map();
  private suspiciousIPs: Set<string> = new Set();
  private blockedIPs: Set<string> = new Set();

  constructor() {
    this.supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || '',
      process.env.SUPABASE_SERVICE_ROLE_KEY || ''
    );
    this.initializeSecurityLists();
  }

  /**
   * Initialize security lists from database
   */
  private async initializeSecurityLists(): Promise<void> {
    try {
      // Load blocked IPs from database
      const { data: blockedIPs } = await this.supabase
        .from('security_audit_log')
        .select('ip_address')
        .eq('outcome', 'BLOCKED')
        .eq('risk_level', 'CRITICAL')
        .gte('timestamp', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

      if (blockedIPs) {
        blockedIPs.forEach((record: any) => {
          if (record.ip_address) {
            this.blockedIPs.add(record.ip_address);
          }
        });
      }

      // Load suspicious IPs
      const { data: suspiciousIPs } = await this.supabase
        .from('security_audit_log')
        .select('ip_address')
        .in('outcome', ['FAILURE', 'BLOCKED'])
        .gte('timestamp', new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString());

      if (suspiciousIPs) {
        suspiciousIPs.forEach((record: any) => {
          if (record.ip_address) {
            this.suspiciousIPs.add(record.ip_address);
          }
        });
      }
    } catch (error) {
      console.error('Failed to initialize security lists:', error);
    }
  }

  /**
   * Main security validation method
   */
  async validateRequest(request: NextRequest): Promise<SecurityValidationResult> {
    try {
      const context = await this.buildSecurityContext(request);
      
      // Check if IP is blocked
      if (this.blockedIPs.has(context.ipAddress)) {
        await this.logSecurityEvent(
          context.userId || 'anonymous',
          context.userType || 'unknown',
          'REQUEST_BLOCKED',
          'IP_BLOCKED',
          'BLOCKED',
          'CRITICAL',
          context
        );
        
        return {
          allowed: false,
          reason: 'IP address is blocked due to security violations',
          riskLevel: 'CRITICAL',
          recommendations: ['Contact support to resolve security issues'],
          violations: [{
            rule: 'IP_BLOCKING',
            severity: 'CRITICAL',
            description: 'Request from blocked IP address'
          }]
        };
      }

      // Check rate limiting
      const rateLimitResult = await this.checkRateLimit(context);
      if (!rateLimitResult.allowed) {
        await this.logSecurityEvent(
          context.userId || 'anonymous',
          context.userType || 'unknown',
          'RATE_LIMIT_EXCEEDED',
          'API_ENDPOINT',
          'BLOCKED',
          'HIGH',
          context
        );
        
        return {
          allowed: false,
          reason: 'Rate limit exceeded',
          riskLevel: 'HIGH',
          recommendations: ['Reduce request frequency', 'Wait before retrying'],
          violations: [{
            rule: 'RATE_LIMITING',
            severity: 'HIGH',
            description: 'Too many requests in time window'
          }]
        };
      }

      // Perform security assessment
      const assessment = await securityStandardsService.performSecurityAssessment(
        context.userId || 'anonymous',
        context.userType || 'unknown',
        'REGISTRATION',
        {
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
          geolocation: context.geolocation,
          rateLimitStatus: context.rateLimitStatus,
          anomalyScore: this.calculateAnomalyScore(context)
        }
      );

      // Generate security token for valid requests
      let securityToken: string | undefined;
      if (assessment.riskLevel !== 'CRITICAL') {
        securityToken = securityStandardsService.generateSecurityToken({
          userId: context.userId,
          userType: context.userType,
          ipAddress: context.ipAddress,
          riskLevel: assessment.riskLevel
        });
      }

      // Log security event
      await this.logSecurityEvent(
        context.userId || 'anonymous',
        context.userType || 'unknown',
        'SECURITY_VALIDATION',
        'MIDDLEWARE',
        assessment.riskLevel === 'CRITICAL' ? 'BLOCKED' : 'SUCCESS',
        assessment.riskLevel,
        context
      );

      return {
        allowed: assessment.riskLevel !== 'CRITICAL',
        reason: assessment.riskLevel === 'CRITICAL' ? 'Critical security violations detected' : undefined,
        riskLevel: assessment.riskLevel,
        securityToken,
        recommendations: assessment.recommendations,
        violations: assessment.violations.map(v => ({
          rule: v.ruleName,
          severity: v.severity,
          description: v.description
        }))
      };
    } catch (error) {
      console.error('Security validation error:', error);
      
      // Fail securely - block request on error
      return {
        allowed: false,
        reason: 'Security validation failed',
        riskLevel: 'HIGH',
        recommendations: ['Try again later', 'Contact support if issue persists'],
        violations: [{
          rule: 'SYSTEM_ERROR',
          severity: 'HIGH',
          description: 'Security validation system error'
        }]
      };
    }
  }

  /**
   * Validate registration request with comprehensive security checks
   */
  async validateRegistration(registrationData: RegistrationSecurityCheck): Promise<SecurityValidationResult> {
    try {
      const violations: Array<{ rule: string; severity: string; description: string }> = [];
      const recommendations: string[] = [];
      let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';

      // Check for duplicate registrations
      if (registrationData.email || registrationData.phoneNumber) {
        const duplicateCheck = await duplicatePreventionService.checkForDuplicates(
          registrationData.email,
          registrationData.phoneNumber
        );

        if (duplicateCheck.hasDuplicates) {
          violations.push({
            rule: 'DUPLICATE_REGISTRATION',
            severity: 'CRITICAL',
            description: `Duplicate registration detected: ${duplicateCheck.conflicts.join(', ')}`
          });
          riskLevel = 'CRITICAL';
          recommendations.push('Use different email and phone number');
        }
      }

      // Validate professional registration requirements
      if (registrationData.userType === 'PROFESSIONAL') {
        if (!registrationData.email || !registrationData.phoneNumber || !registrationData.affiliateNumber) {
          violations.push({
            rule: 'PROFESSIONAL_REQUIREMENTS',
            severity: 'CRITICAL',
            description: 'Professional registration requires email, phone, and affiliate number'
          });
          riskLevel = 'CRITICAL';
          recommendations.push('Provide all required professional registration fields');
        }

        // Validate affiliate number format and existence
        if (registrationData.affiliateNumber) {
          const affiliateValid = await this.validateAffiliateNumber(registrationData.affiliateNumber);
          if (!affiliateValid) {
            violations.push({
              rule: 'INVALID_AFFILIATE',
              severity: 'HIGH',
              description: 'Invalid or non-existent affiliate number'
            });
            riskLevel = riskLevel === 'CRITICAL' ? 'CRITICAL' : 'HIGH';
            recommendations.push('Verify affiliate number with your sponsor');
          }
        }
      }

      // Check IP reputation
      if (this.suspiciousIPs.has(registrationData.ipAddress)) {
        violations.push({
          rule: 'SUSPICIOUS_IP',
          severity: 'MEDIUM',
          description: 'Registration from suspicious IP address'
        });
        riskLevel = riskLevel === 'LOW' ? 'MEDIUM' : riskLevel;
        recommendations.push('Complete additional verification steps');
      }

      // Validate email format and domain
      if (registrationData.email) {
        const emailValidation = this.validateEmailSecurity(registrationData.email);
        if (!emailValidation.valid) {
          violations.push({
            rule: 'EMAIL_SECURITY',
            severity: emailValidation.severity,
            description: emailValidation.reason
          });
          if (emailValidation.severity === 'HIGH' && riskLevel !== 'CRITICAL') {
            riskLevel = 'HIGH';
          }
          recommendations.push('Use a valid email from a trusted provider');
        }
      }

      // Validate phone number format
      if (registrationData.phoneNumber) {
        const phoneValidation = this.validatePhoneNumberSecurity(registrationData.phoneNumber);
        if (!phoneValidation.valid) {
          violations.push({
            rule: 'PHONE_SECURITY',
            severity: phoneValidation.severity,
            description: phoneValidation.reason
          });
          if (phoneValidation.severity === 'HIGH' && riskLevel !== 'CRITICAL') {
            riskLevel = 'HIGH';
          }
          recommendations.push('Use a valid phone number');
        }
      }

      // Generate security token for valid registrations
      let securityToken: string | undefined;
      if (riskLevel !== 'CRITICAL') {
        securityToken = securityStandardsService.generateSecurityToken({
          email: registrationData.email,
          phoneNumber: registrationData.phoneNumber,
          userType: registrationData.userType,
          ipAddress: registrationData.ipAddress,
          riskLevel
        });
      }

      // Log registration security check
      await this.logSecurityEvent(
        registrationData.email || registrationData.phoneNumber || 'anonymous',
        registrationData.userType,
        'REGISTRATION_VALIDATION',
        'REGISTRATION_FORM',
        riskLevel === 'CRITICAL' ? 'BLOCKED' : 'SUCCESS',
        riskLevel,
        {
          ipAddress: registrationData.ipAddress,
          userAgent: registrationData.userAgent,
          userType: registrationData.userType,
          hasEmail: !!registrationData.email,
          hasPhone: !!registrationData.phoneNumber,
          hasAffiliate: !!registrationData.affiliateNumber
        }
      );

      return {
        allowed: riskLevel !== 'CRITICAL',
        reason: riskLevel === 'CRITICAL' ? 'Critical security violations in registration data' : undefined,
        riskLevel,
        securityToken,
        recommendations,
        violations
      };
    } catch (error) {
      console.error('Registration validation error:', error);
      
      return {
        allowed: false,
        reason: 'Registration validation failed',
        riskLevel: 'HIGH',
        recommendations: ['Try again later', 'Contact support if issue persists'],
        violations: [{
          rule: 'SYSTEM_ERROR',
          severity: 'HIGH',
          description: 'Registration validation system error'
        }]
      };
    }
  }

  /**
   * Build security context from request
   */
  private async buildSecurityContext(request: NextRequest): Promise<SecurityContext> {
    const ipAddress = this.extractIPAddress(request);
    const userAgent = request.headers.get('user-agent') || 'unknown';
    
    // Extract user info from headers or auth
    const userId = request.headers.get('x-user-id');
    const userType = request.headers.get('x-user-type');
    
    // Get geolocation (simplified - in production use a proper service)
    const geolocation = await this.getGeolocation(ipAddress);
    
    // Check rate limit status
    const rateLimitStatus = await this.getRateLimitStatus(ipAddress, request.nextUrl.pathname);
    
    // Determine risk level based on various factors
    const riskLevel = this.calculateRiskLevel({
      ipAddress,
      userAgent,
      geolocation,
      rateLimitStatus
    });

    return {
      request,
      ipAddress,
      userAgent,
      userId: userId || undefined,
      userType: userType || undefined,
      riskLevel,
      rateLimitStatus,
      geolocation
    };
  }

  /**
   * Extract IP address from request
   */
  private extractIPAddress(request: NextRequest): string {
    // Check various headers for real IP
    const forwarded = request.headers.get('x-forwarded-for');
    const realIP = request.headers.get('x-real-ip');
    const cfConnectingIP = request.headers.get('cf-connecting-ip');
    
    if (cfConnectingIP) return cfConnectingIP;
    if (realIP) return realIP;
    if (forwarded) return forwarded.split(',')[0].trim();
    
    return request.ip || '127.0.0.1';
  }

  /**
   * Get geolocation for IP address
   */
  private async getGeolocation(ipAddress: string): Promise<{ country: string; region: string; city: string } | undefined> {
    try {
      // In production, use a proper geolocation service
      // This is a simplified implementation
      if (ipAddress === '127.0.0.1' || ipAddress.startsWith('192.168.') || ipAddress.startsWith('10.')) {
        return {
          country: 'Local',
          region: 'Local',
          city: 'Local'
        };
      }
      
      // Mock geolocation - replace with actual service
      return {
        country: 'Unknown',
        region: 'Unknown',
        city: 'Unknown'
      };
    } catch (error) {
      console.error('Geolocation error:', error);
      return undefined;
    }
  }

  /**
   * Check rate limiting
   */
  private async checkRateLimit(context: SecurityContext): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
    try {
      const key = `${context.ipAddress}:${context.request.nextUrl.pathname}`;
      const now = Date.now();
      const windowMs = 60 * 60 * 1000; // 1 hour
      const maxRequests = context.userType === 'PROFESSIONAL' ? 200 : 100;
      
      const cached = this.rateLimitCache.get(key);
      
      if (!cached || now > cached.resetTime) {
        // New window
        this.rateLimitCache.set(key, {
          count: 1,
          resetTime: now + windowMs
        });
        
        return {
          allowed: true,
          remaining: maxRequests - 1,
          resetTime: now + windowMs
        };
      }
      
      if (cached.count >= maxRequests) {
        return {
          allowed: false,
          remaining: 0,
          resetTime: cached.resetTime
        };
      }
      
      cached.count++;
      this.rateLimitCache.set(key, cached);
      
      return {
        allowed: true,
        remaining: maxRequests - cached.count,
        resetTime: cached.resetTime
      };
    } catch (error) {
      console.error('Rate limit check error:', error);
      return { allowed: true, remaining: 100, resetTime: Date.now() + 3600000 };
    }
  }

  /**
   * Get rate limit status
   */
  private async getRateLimitStatus(ipAddress: string, endpoint: string): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
    return this.checkRateLimit({
      ipAddress,
      request: { nextUrl: { pathname: endpoint } }
    } as SecurityContext);
  }

  /**
   * Calculate anomaly score
   */
  private calculateAnomalyScore(context: SecurityContext): number {
    let score = 0;
    
    // Check for suspicious patterns
    if (this.suspiciousIPs.has(context.ipAddress)) score += 0.3;
    if (context.userAgent.includes('bot') || context.userAgent.includes('crawler')) score += 0.2;
    if (context.rateLimitStatus.remaining < 10) score += 0.4;
    if (context.geolocation?.country === 'Unknown') score += 0.1;
    
    return Math.min(score, 1.0);
  }

  /**
   * Calculate risk level
   */
  private calculateRiskLevel(factors: any): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    let riskScore = 0;
    
    if (this.blockedIPs.has(factors.ipAddress)) riskScore += 10;
    if (this.suspiciousIPs.has(factors.ipAddress)) riskScore += 5;
    if (factors.rateLimitStatus && !factors.rateLimitStatus.allowed) riskScore += 7;
    if (factors.userAgent && factors.userAgent.includes('bot')) riskScore += 3;
    
    if (riskScore >= 10) return 'CRITICAL';
    if (riskScore >= 7) return 'HIGH';
    if (riskScore >= 3) return 'MEDIUM';
    return 'LOW';
  }

  /**
   * Validate affiliate number
   */
  private async validateAffiliateNumber(affiliateNumber: string): Promise<boolean> {
    try {
      const { data, error } = await this.supabase
        .from('secure_registrations')
        .select('uin')
        .eq('uin', affiliateNumber)
        .eq('is_active', true)
        .single();
      
      return !error && !!data;
    } catch (error) {
      console.error('Affiliate validation error:', error);
      return false;
    }
  }

  /**
   * Validate email security
   */
  private validateEmailSecurity(email: string): { valid: boolean; severity: string; reason: string } {
    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return {
        valid: false,
        severity: 'HIGH',
        reason: 'Invalid email format'
      };
    }
    
    // Check for suspicious domains
    const domain = email.split('@')[1].toLowerCase();
    const suspiciousDomains = ['tempmail.org', '10minutemail.com', 'guerrillamail.com'];
    
    if (suspiciousDomains.includes(domain)) {
      return {
        valid: false,
        severity: 'HIGH',
        reason: 'Temporary email domains not allowed'
      };
    }
    
    return { valid: true, severity: 'LOW', reason: 'Valid email' };
  }

  /**
   * Validate phone number security
   */
  private validatePhoneNumberSecurity(phoneNumber: string): { valid: boolean; severity: string; reason: string } {
    // Basic phone number validation
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    if (!phoneRegex.test(phoneNumber.replace(/[\s-()]/g, ''))) {
      return {
        valid: false,
        severity: 'MEDIUM',
        reason: 'Invalid phone number format'
      };
    }
    
    return { valid: true, severity: 'LOW', reason: 'Valid phone number' };
  }

  /**
   * Log security event
   */
  private async logSecurityEvent(
    userId: string,
    userType: string,
    action: string,
    resource: string,
    outcome: 'SUCCESS' | 'FAILURE' | 'BLOCKED',
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
    context: any
  ): Promise<void> {
    try {
      await securityStandardsService.logSecurityEvent(
        userId,
        userType,
        action,
        resource,
        outcome,
        riskLevel,
        context.ipAddress || 'unknown',
        context.userAgent || 'unknown',
        {
          geolocation: context.geolocation,
          rateLimitStatus: context.rateLimitStatus,
          anomalyScore: context.anomalyScore,
          timestamp: new Date().toISOString()
        }
      );
    } catch (error) {
      console.error('Failed to log security event:', error);
    }
  }

  /**
   * Clean up expired cache entries
   */
  private cleanupCache(): void {
    const now = Date.now();
    for (const [key, value] of this.rateLimitCache.entries()) {
      if (now > value.resetTime) {
        this.rateLimitCache.delete(key);
      }
    }
  }

  /**
   * Initialize periodic cleanup
   */
  public startCleanupTimer(): void {
    setInterval(() => {
      this.cleanupCache();
      this.initializeSecurityLists();
    }, 5 * 60 * 1000); // Every 5 minutes
  }
}

// Export singleton instance
export const securityMiddleware = new SecurityMiddleware();

// Start cleanup timer
if (typeof window === 'undefined') {
  securityMiddleware.startCleanupTimer();
}