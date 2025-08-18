// Security Middleware for Supabase Edge Functions
// Implements comprehensive security controls for MLM registration system

export interface SecurityValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  violations: Array<{
    rule: string;
    severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    description: string;
  }>;
  securityViolations: Array<{
    rule: string;
    severity: string;
    description: string;
  }>;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  securityToken?: string;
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
 * Security Middleware for Edge Functions
 */
export class SecurityMiddleware {
  private rateLimitCache: Map<string, { count: number; resetTime: number }> = new Map();
  private suspiciousIPs: Set<string> = new Set();
  private blockedIPs: Set<string> = new Set();

  constructor() {
    // Initialize with known suspicious patterns
    this.initializeSecurityLists();
  }

  /**
   * Initialize security lists
   */
  private initializeSecurityLists(): void {
    // Add known suspicious IP patterns
    // In production, load from database
  }

  /**
   * Validate registration request
   */
  async validateRequest(request: Request, registrationData: any): Promise<SecurityValidationResult> {
    const violations: Array<{
      rule: string;
      severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
      description: string;
    }> = [];
    const errors: string[] = [];
    const warnings: string[] = [];
    const securityViolations: Array<{
      rule: string;
      severity: string;
      description: string;
    }> = [];

    try {
      const ipAddress = this.extractIPAddress(request);
      const userAgent = request.headers.get('user-agent') || 'unknown';

      // Check IP blocking
      if (this.blockedIPs.has(ipAddress)) {
        violations.push({
          rule: 'IP_BLOCKED',
          severity: 'CRITICAL',
          description: 'Request from blocked IP address'
        });
        errors.push('Access denied from this IP address');
      }

      // Check rate limiting
      const rateLimitResult = await this.checkRateLimit(ipAddress, '/secure-registration');
      if (!rateLimitResult.allowed) {
        violations.push({
          rule: 'RATE_LIMIT_EXCEEDED',
          severity: 'HIGH',
          description: 'Too many requests in time window'
        });
        errors.push('Rate limit exceeded. Please try again later.');
      }

      // Validate professional registration requirements
      if (registrationData.userType === 'PROFESSIONAL') {
        if (!registrationData.email || !registrationData.phoneNumber || !registrationData.affiliateNumber) {
          violations.push({
            rule: 'PROFESSIONAL_REQUIREMENTS',
            severity: 'CRITICAL',
            description: 'Professional registration requires email, phone, and affiliate number'
          });
          errors.push('Professional registration requires email, phone number, and affiliate number');
        }
      }

      // Validate email security
      if (registrationData.email) {
        const emailValidation = this.validateEmailSecurity(registrationData.email);
        if (!emailValidation.valid) {
          violations.push({
            rule: 'EMAIL_SECURITY',
            severity: emailValidation.severity as 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
            description: emailValidation.reason
          });
          if (emailValidation.severity === 'HIGH' || emailValidation.severity === 'CRITICAL') {
            errors.push(emailValidation.reason);
          } else {
            warnings.push(emailValidation.reason);
          }
        }
      }

      // Validate phone number security
      if (registrationData.phoneNumber) {
        const phoneValidation = this.validatePhoneNumberSecurity(registrationData.phoneNumber);
        if (!phoneValidation.valid) {
          violations.push({
            rule: 'PHONE_SECURITY',
            severity: phoneValidation.severity as 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
            description: phoneValidation.reason
          });
          if (phoneValidation.severity === 'HIGH' || phoneValidation.severity === 'CRITICAL') {
            errors.push(phoneValidation.reason);
          } else {
            warnings.push(phoneValidation.reason);
          }
        }
      }

      // Check for suspicious patterns
      if (this.suspiciousIPs.has(ipAddress)) {
        violations.push({
          rule: 'SUSPICIOUS_IP',
          severity: 'MEDIUM',
          description: 'Registration from suspicious IP address'
        });
        warnings.push('Additional verification may be required');
      }

      // Determine overall risk level
      const riskLevel = this.calculateRiskLevel(violations);

      // Convert violations to security violations format
      violations.forEach(v => {
        securityViolations.push({
          rule: v.rule,
          severity: v.severity,
          description: v.description
        });
      });

      // Generate security token for valid requests
      let securityToken: string | undefined;
      if (riskLevel !== 'CRITICAL' && errors.length === 0) {
        securityToken = this.generateSecurityToken({
          ipAddress,
          userAgent,
          userType: registrationData.userType,
          riskLevel
        });
      }

      return {
        isValid: errors.length === 0,
        errors,
        warnings,
        violations,
        securityViolations,
        riskLevel,
        securityToken
      };
    } catch (error) {
      console.error('Security validation error:', error);
      return {
        isValid: false,
        errors: ['Security validation failed'],
        warnings: [],
        violations: [{
          rule: 'SYSTEM_ERROR',
          severity: 'HIGH',
          description: 'Security validation system error'
        }],
        securityViolations: [{
          rule: 'SYSTEM_ERROR',
          severity: 'HIGH',
          description: 'Security validation system error'
        }],
        riskLevel: 'HIGH'
      };
    }
  }

  /**
   * Extract IP address from request
   */
  private extractIPAddress(request: Request): string {
    const forwarded = request.headers.get('x-forwarded-for');
    const realIP = request.headers.get('x-real-ip');
    const cfConnectingIP = request.headers.get('cf-connecting-ip');
    
    if (cfConnectingIP) return cfConnectingIP;
    if (realIP) return realIP;
    if (forwarded) return forwarded.split(',')[0].trim();
    
    return '127.0.0.1';
  }

  /**
   * Check rate limiting
   */
  private async checkRateLimit(ipAddress: string, endpoint: string): Promise<{ allowed: boolean; remaining: number; resetTime: number }> {
    try {
      const key = `${ipAddress}:${endpoint}`;
      const now = Date.now();
      const windowMs = 60 * 60 * 1000; // 1 hour
      const maxRequests = 100;
      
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
    const suspiciousDomains = ['tempmail.org', '10minutemail.com', 'guerrillamail.com', 'mailinator.com'];
    
    if (suspiciousDomains.includes(domain)) {
      return {
        valid: false,
        severity: 'HIGH',
        reason: 'Temporary email domains not allowed'
      };
    }
    
    // Check for plus addressing abuse
    if (email.includes('+') && email.split('+')[1].split('@')[0].length > 10) {
      return {
        valid: false,
        severity: 'MEDIUM',
        reason: 'Suspicious email format detected'
      };
    }
    
    return { valid: true, severity: 'LOW', reason: 'Valid email' };
  }

  /**
   * Validate phone number security
   */
  private validatePhoneNumberSecurity(phoneNumber: string): { valid: boolean; severity: string; reason: string } {
    // Remove formatting
    const cleanPhone = phoneNumber.replace(/[\s-()]/g, '');
    
    // Basic phone number validation
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    if (!phoneRegex.test(cleanPhone)) {
      return {
        valid: false,
        severity: 'MEDIUM',
        reason: 'Invalid phone number format'
      };
    }
    
    // Check for suspicious patterns
    if (/^(\d)\1{6,}$/.test(cleanPhone)) {
      return {
        valid: false,
        severity: 'HIGH',
        reason: 'Suspicious phone number pattern'
      };
    }
    
    return { valid: true, severity: 'LOW', reason: 'Valid phone number' };
  }

  /**
   * Calculate risk level based on violations
   */
  private calculateRiskLevel(violations: Array<{ severity: string }>): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    let riskScore = 0;
    
    violations.forEach(v => {
      switch (v.severity) {
        case 'CRITICAL': riskScore += 10; break;
        case 'HIGH': riskScore += 7; break;
        case 'MEDIUM': riskScore += 4; break;
        case 'LOW': riskScore += 1; break;
      }
    });
    
    if (riskScore >= 10) return 'CRITICAL';
    if (riskScore >= 7) return 'HIGH';
    if (riskScore >= 4) return 'MEDIUM';
    return 'LOW';
  }

  /**
   * Generate security token
   */
  private generateSecurityToken(payload: Record<string, any>): string {
    try {
      const secret = Deno.env.get('SECURITY_TOKEN_SECRET') || 'default-secret';
      const timestamp = Date.now();
      const data = JSON.stringify({ ...payload, timestamp });
      
      // Create HMAC signature
      const encoder = new TextEncoder();
      const keyData = encoder.encode(secret);
      const messageData = encoder.encode(data);
      
      // Simple base64 encoding for demo (use proper crypto in production)
      const token = btoa(`${data}.${timestamp}`);
      
      return token;
    } catch (error) {
      console.error('Generate security token error:', error);
      throw new Error('Failed to generate security token');
    }
  }

  /**
   * Clean up expired cache entries
   */
  public cleanupCache(): void {
    const now = Date.now();
    for (const [key, value] of this.rateLimitCache.entries()) {
      if (now > value.resetTime) {
        this.rateLimitCache.delete(key);
      }
    }
  }
}