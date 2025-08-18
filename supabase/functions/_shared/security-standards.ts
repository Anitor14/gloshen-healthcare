// Security Standards Service for Supabase Edge Functions
// Implements ISO/CCIE/CCNA/DEV NET security standards for MLM registration

export interface SecurityPolicy {
  id: string;
  name: string;
  description: string;
  rules: SecurityRule[];
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  isActive: boolean;
}

export interface SecurityRule {
  id: string;
  name: string;
  condition: string;
  action: 'ALLOW' | 'DENY' | 'WARN' | 'LOG';
  message: string;
}

export interface SecurityAssessment {
  id: string;
  userId?: string;
  ipAddress: string;
  userAgent: string;
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  violations: SecurityViolation[];
  complianceStatus: 'COMPLIANT' | 'NON_COMPLIANT' | 'PENDING';
  assessmentDate: string;
}

export interface SecurityViolation {
  rule: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  timestamp: string;
}

export interface MLMPermission {
  id: string;
  userType: string;
  action: string;
  resource: string;
  conditions: Record<string, any>;
  isAllowed: boolean;
}

/**
 * Security Standards Service
 * Implements comprehensive security controls based on industry standards
 */
export class SecurityStandardsService {
  private securityPolicies: Map<string, SecurityPolicy> = new Map();
  private mlmPermissions: Map<string, MLMPermission> = new Map();

  constructor() {
    this.initializeSecurityPolicies();
    this.initializeMLMPermissions();
  }

  /**
   * Initialize security policies based on industry standards
   */
  private initializeSecurityPolicies(): void {
    const policies: SecurityPolicy[] = [
      {
        id: 'ISO27001_ACCESS_CONTROL',
        name: 'ISO 27001 Access Control',
        description: 'Access control based on ISO 27001 standards',
        severity: 'HIGH',
        isActive: true,
        rules: [
          {
            id: 'AC001',
            name: 'Strong Authentication Required',
            condition: 'userType === "PROFESSIONAL"',
            action: 'DENY',
            message: 'Professional users must provide complete authentication credentials'
          },
          {
            id: 'AC002',
            name: 'Rate Limiting',
            condition: 'requestCount > 100',
            action: 'DENY',
            message: 'Rate limit exceeded for IP address'
          }
        ]
      },
      {
        id: 'CCIE_NETWORK_SECURITY',
        name: 'CCIE Network Security',
        description: 'Network security controls based on CCIE standards',
        severity: 'HIGH',
        isActive: true,
        rules: [
          {
            id: 'NS001',
            name: 'IP Reputation Check',
            condition: 'ipReputation < 50',
            action: 'WARN',
            message: 'Registration from low reputation IP address'
          },
          {
            id: 'NS002',
            name: 'Geolocation Validation',
            condition: 'suspiciousGeolocation === true',
            action: 'LOG',
            message: 'Registration from suspicious geographic location'
          }
        ]
      },
      {
        id: 'CCNA_DATA_PROTECTION',
        name: 'CCNA Data Protection',
        description: 'Data protection controls based on CCNA standards',
        severity: 'MEDIUM',
        isActive: true,
        rules: [
          {
            id: 'DP001',
            name: 'Email Validation',
            condition: 'emailFormat === "invalid"',
            action: 'DENY',
            message: 'Invalid email format provided'
          },
          {
            id: 'DP002',
            name: 'Phone Number Validation',
            condition: 'phoneFormat === "invalid"',
            action: 'DENY',
            message: 'Invalid phone number format provided'
          }
        ]
      },
      {
        id: 'DEVNET_API_SECURITY',
        name: 'DevNet API Security',
        description: 'API security controls based on DevNet standards',
        severity: 'HIGH',
        isActive: true,
        rules: [
          {
            id: 'API001',
            name: 'Input Sanitization',
            condition: 'containsMaliciousInput === true',
            action: 'DENY',
            message: 'Malicious input detected in request'
          },
          {
            id: 'API002',
            name: 'Request Size Limit',
            condition: 'requestSize > 1048576',
            action: 'DENY',
            message: 'Request size exceeds maximum allowed limit'
          }
        ]
      }
    ];

    policies.forEach(policy => {
      this.securityPolicies.set(policy.id, policy);
    });
  }

  /**
   * Initialize MLM permissions
   */
  private initializeMLMPermissions(): void {
    const permissions: MLMPermission[] = [
      {
        id: 'PROF_REGISTER',
        userType: 'PROFESSIONAL',
        action: 'REGISTER',
        resource: 'USER_ACCOUNT',
        conditions: {
          requiresAffiliateNumber: true,
          requiresEmailAndPhone: true,
          requiresVerification: true
        },
        isAllowed: true
      },
      {
        id: 'TUTOR_REGISTER',
        userType: 'TUTOR',
        action: 'REGISTER',
        resource: 'USER_ACCOUNT',
        conditions: {
          requiresAffiliateNumber: false,
          requiresEmailOrPhone: true,
          requiresVerification: false
        },
        isAllowed: true
      },
      {
        id: 'CLIENT_REGISTER',
        userType: 'CLIENT',
        action: 'REGISTER',
        resource: 'USER_ACCOUNT',
        conditions: {
          requiresAffiliateNumber: false,
          requiresEmailOrPhone: true,
          requiresVerification: false
        },
        isAllowed: true
      },
      {
        id: 'EMPLOYER_REGISTER',
        userType: 'EMPLOYER',
        action: 'REGISTER',
        resource: 'USER_ACCOUNT',
        conditions: {
          requiresAffiliateNumber: false,
          requiresEmailOrPhone: true,
          requiresVerification: false
        },
        isAllowed: true
      }
    ];

    permissions.forEach(permission => {
      const key = `${permission.userType}_${permission.action}_${permission.resource}`;
      this.mlmPermissions.set(key, permission);
    });
  }

  /**
   * Perform security assessment
   */
  async performSecurityAssessment(request: {
    ipAddress: string;
    userAgent: string;
    userType: string;
    email?: string;
    phoneNumber?: string;
    affiliateNumber?: string;
  }): Promise<SecurityAssessment> {
    const violations: SecurityViolation[] = [];
    let riskScore = 0;

    try {
      // Evaluate all active security policies
      for (const policy of this.securityPolicies.values()) {
        if (!policy.isActive) continue;

        for (const rule of policy.rules) {
          const ruleResult = await this.evaluateRule(rule, request);
          if (ruleResult.violated) {
            violations.push({
              rule: rule.id,
              severity: policy.severity,
              description: rule.message,
              timestamp: new Date().toISOString()
            });

            // Add to risk score
            switch (policy.severity) {
              case 'CRITICAL': riskScore += 10; break;
              case 'HIGH': riskScore += 7; break;
              case 'MEDIUM': riskScore += 4; break;
              case 'LOW': riskScore += 1; break;
            }
          }
        }
      }

      // Determine risk level
      let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
      if (riskScore >= 20) riskLevel = 'CRITICAL';
      else if (riskScore >= 10) riskLevel = 'HIGH';
      else if (riskScore >= 5) riskLevel = 'MEDIUM';
      else riskLevel = 'LOW';

      // Determine compliance status
      const criticalViolations = violations.filter(v => v.severity === 'CRITICAL');
      const highViolations = violations.filter(v => v.severity === 'HIGH');
      
      let complianceStatus: 'COMPLIANT' | 'NON_COMPLIANT' | 'PENDING';
      if (criticalViolations.length > 0) {
        complianceStatus = 'NON_COMPLIANT';
      } else if (highViolations.length > 0) {
        complianceStatus = 'PENDING';
      } else {
        complianceStatus = 'COMPLIANT';
      }

      return {
        id: this.generateAssessmentId(),
        ipAddress: request.ipAddress,
        userAgent: request.userAgent,
        riskScore,
        riskLevel,
        violations,
        complianceStatus,
        assessmentDate: new Date().toISOString()
      };
    } catch (error) {
      console.error('Security assessment error:', error);
      return {
        id: this.generateAssessmentId(),
        ipAddress: request.ipAddress,
        userAgent: request.userAgent,
        riskScore: 100,
        riskLevel: 'CRITICAL',
        violations: [{
          rule: 'SYSTEM_ERROR',
          severity: 'CRITICAL',
          description: 'Security assessment system error',
          timestamp: new Date().toISOString()
        }],
        complianceStatus: 'NON_COMPLIANT',
        assessmentDate: new Date().toISOString()
      };
    }
  }

  /**
   * Evaluate a security rule
   */
  private async evaluateRule(rule: SecurityRule, request: any): Promise<{ violated: boolean; message?: string }> {
    try {
      // Simple rule evaluation (in production, use a proper rule engine)
      switch (rule.id) {
        case 'AC001': // Strong Authentication Required
          if (request.userType === 'PROFESSIONAL') {
            const hasComplete = request.email && request.phoneNumber && request.affiliateNumber;
            return { violated: !hasComplete, message: rule.message };
          }
          return { violated: false };

        case 'AC002': // Rate Limiting
          // This would be checked against actual rate limit data
          return { violated: false };

        case 'NS001': // IP Reputation Check
          // This would check against IP reputation services
          return { violated: false };

        case 'NS002': // Geolocation Validation
          // This would check against geolocation services
          return { violated: false };

        case 'DP001': // Email Validation
          if (request.email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            return { violated: !emailRegex.test(request.email), message: rule.message };
          }
          return { violated: false };

        case 'DP002': // Phone Number Validation
          if (request.phoneNumber) {
            const phoneRegex = /^\+?[1-9]\d{1,14}$/;
            const cleanPhone = request.phoneNumber.replace(/[\s-()]/g, '');
            return { violated: !phoneRegex.test(cleanPhone), message: rule.message };
          }
          return { violated: false };

        case 'API001': // Input Sanitization
          const maliciousPatterns = ['<script', 'javascript:', 'onload=', 'onerror='];
          const requestStr = JSON.stringify(request).toLowerCase();
          const hasMalicious = maliciousPatterns.some(pattern => requestStr.includes(pattern));
          return { violated: hasMalicious, message: rule.message };

        case 'API002': // Request Size Limit
          const requestSize = JSON.stringify(request).length;
          return { violated: requestSize > 1048576, message: rule.message };

        default:
          return { violated: false };
      }
    } catch (error) {
      console.error(`Rule evaluation error for ${rule.id}:`, error);
      return { violated: true, message: 'Rule evaluation failed' };
    }
  }

  /**
   * Validate MLM action
   */
  validateMLMAction(userType: string, action: string, resource: string, context: any): {
    allowed: boolean;
    reason?: string;
    conditions?: Record<string, any>;
  } {
    try {
      const key = `${userType}_${action}_${resource}`;
      const permission = this.mlmPermissions.get(key);

      if (!permission) {
        return {
          allowed: false,
          reason: `No permission defined for ${userType} to ${action} ${resource}`
        };
      }

      if (!permission.isAllowed) {
        return {
          allowed: false,
          reason: `Action ${action} on ${resource} is not allowed for ${userType}`
        };
      }

      // Check conditions
      const conditions = permission.conditions;
      
      if (conditions.requiresAffiliateNumber && !context.affiliateNumber) {
        return {
          allowed: false,
          reason: 'Affiliate number is required for this action',
          conditions
        };
      }

      if (conditions.requiresEmailAndPhone && (!context.email || !context.phoneNumber)) {
        return {
          allowed: false,
          reason: 'Both email and phone number are required for this action',
          conditions
        };
      }

      if (conditions.requiresEmailOrPhone && (!context.email && !context.phoneNumber)) {
        return {
          allowed: false,
          reason: 'Either email or phone number is required for this action',
          conditions
        };
      }

      return {
        allowed: true,
        conditions
      };
    } catch (error) {
      console.error('MLM action validation error:', error);
      return {
        allowed: false,
        reason: 'Validation system error'
      };
    }
  }

  /**
   * Generate security token
   */
  generateSecurityToken(payload: Record<string, any>): string {
    try {
      const timestamp = Date.now();
      const data = {
        ...payload,
        timestamp,
        nonce: Math.random().toString(36).substring(2)
      };
      
      // In production, use proper JWT or similar
      return btoa(JSON.stringify(data));
    } catch (error) {
      console.error('Generate security token error:', error);
      throw new Error('Failed to generate security token');
    }
  }

  /**
   * Verify security token
   */
  verifySecurityToken(token: string): { valid: boolean; payload?: any; error?: string } {
    try {
      const decoded = JSON.parse(atob(token));
      const now = Date.now();
      const tokenAge = now - decoded.timestamp;
      
      // Token expires after 1 hour
      if (tokenAge > 3600000) {
        return { valid: false, error: 'Token expired' };
      }
      
      return { valid: true, payload: decoded };
    } catch (error) {
      console.error('Verify security token error:', error);
      return { valid: false, error: 'Invalid token format' };
    }
  }

  /**
   * Generate assessment ID
   */
  private generateAssessmentId(): string {
    return `SA_${Date.now()}_${Math.random().toString(36).substring(2)}`;
  }

  /**
   * Get security policies
   */
  getSecurityPolicies(): SecurityPolicy[] {
    return Array.from(this.securityPolicies.values());
  }

  /**
   * Get MLM permissions
   */
  getMLMPermissions(): MLMPermission[] {
    return Array.from(this.mlmPermissions.values());
  }
}