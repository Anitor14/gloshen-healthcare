/**
 * Enhanced Duplicate Prevention Service
 * Implements robust authentication logic to prevent duplicate registrations
 * Compliant with ISO/CCIE/CCNA/DEV NET security standards
 */

import { supabase } from '../lib/supabase';
import type { UserType, ProfessionType, TutorCategory, EmployerCategory, ClientCategory, StudentLevel } from './uinsSystem';

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  existingIn: 'secure_registrations' | 'partial_registrations' | 'auth_users' | null;
  conflictType: 'email' | 'phone' | 'both' | null;
  existingUIN?: string;
  securityLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  riskFactors: string[];
}

export interface RegistrationValidationResult {
  isValid: boolean;
  canProceed: boolean;
  registrationType: 'full' | 'partial' | 'blocked';
  errors: string[];
  warnings: string[];
  securityViolations: string[];
  duplicateCheck: DuplicateCheckResult;
}

export interface SecureRegistrationData {
  email?: string;
  phoneNumber?: string;
  firstName: string;
  lastName: string;
  userType: UserType;
  category: string;
  affiliateNumber?: string;
  uplineUIN?: string;
}

class DuplicatePreventionService {
  private readonly MAX_REGISTRATION_ATTEMPTS = 5;
  private readonly SECURITY_COOLDOWN_MINUTES = 15;
  private readonly HIGH_RISK_PATTERNS = [
    /^test.*@.*\.com$/i,
    /^admin.*@.*\.com$/i,
    /^.*\+.*\+.*@.*$/,
    /^.*[0-9]{10,}.*@.*$/
  ];

  /**
   * Comprehensive duplicate check across all registration tables
   */
  async checkForDuplicates(
    email?: string, 
    phoneNumber?: string
  ): Promise<DuplicateCheckResult> {
    const riskFactors: string[] = [];
    let securityLevel: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';

    try {
      // Check in secure_registrations table
      const secureCheck = await this.checkSecureRegistrations(email, phoneNumber);
      if (secureCheck.isDuplicate) {
        return {
          ...secureCheck,
          securityLevel: this.calculateSecurityLevel(email, phoneNumber, riskFactors),
          riskFactors
        };
      }

      // Check in partial_registrations table
      const partialCheck = await this.checkPartialRegistrations(email, phoneNumber);
      if (partialCheck.isDuplicate) {
        return {
          ...partialCheck,
          securityLevel: this.calculateSecurityLevel(email, phoneNumber, riskFactors),
          riskFactors
        };
      }

      // Check in Supabase Auth users
      const authCheck = await this.checkAuthUsers(email);
      if (authCheck.isDuplicate) {
        return {
          ...authCheck,
          securityLevel: this.calculateSecurityLevel(email, phoneNumber, riskFactors),
          riskFactors
        };
      }

      // No duplicates found
      return {
        isDuplicate: false,
        existingIn: null,
        conflictType: null,
        securityLevel: this.calculateSecurityLevel(email, phoneNumber, riskFactors),
        riskFactors
      };

    } catch (error) {
      console.error('Error in duplicate check:', error);
      riskFactors.push('duplicate_check_error');
      
      return {
        isDuplicate: true, // Fail safe - block registration on error
        existingIn: null,
        conflictType: null,
        securityLevel: 'HIGH',
        riskFactors: [...riskFactors, 'system_error']
      };
    }
  }

  /**
   * Check for duplicates in secure_registrations table
   */
  private async checkSecureRegistrations(
    email?: string, 
    phoneNumber?: string
  ): Promise<Omit<DuplicateCheckResult, 'securityLevel' | 'riskFactors'>> {
    const conditions = [];
    const values = [];

    if (email) {
      conditions.push('email = $' + (values.length + 1));
      values.push(email);
    }

    if (phoneNumber) {
      conditions.push('phone_number = $' + (values.length + 1));
      values.push(phoneNumber);
    }

    if (conditions.length === 0) {
      return {
        isDuplicate: false,
        existingIn: null,
        conflictType: null
      };
    }

    const query = `
      SELECT uin, email, phone_number 
      FROM secure_registrations 
      WHERE ${conditions.join(' OR ')}
      AND is_active = true
      LIMIT 1
    `;

    const { data, error } = await supabase.rpc('execute_sql', {
      query,
      params: values
    });

    if (error) {
      throw new Error(`Secure registrations check failed: ${error.message}`);
    }

    if (data && data.length > 0) {
      const existing = data[0];
      const conflictType = this.determineConflictType(existing, email, phoneNumber);
      
      return {
        isDuplicate: true,
        existingIn: 'secure_registrations',
        conflictType,
        existingUIN: existing.uin
      };
    }

    return {
      isDuplicate: false,
      existingIn: null,
      conflictType: null
    };
  }

  /**
   * Check for duplicates in partial_registrations table
   */
  private async checkPartialRegistrations(
    email?: string, 
    phoneNumber?: string
  ): Promise<Omit<DuplicateCheckResult, 'securityLevel' | 'riskFactors'>> {
    const conditions = [];
    const values = [];

    if (email) {
      conditions.push('email = $' + (values.length + 1));
      values.push(email);
    }

    if (phoneNumber) {
      conditions.push('phone_number = $' + (values.length + 1));
      values.push(phoneNumber);
    }

    if (conditions.length === 0) {
      return {
        isDuplicate: false,
        existingIn: null,
        conflictType: null
      };
    }

    const query = `
      SELECT uin, email, phone_number 
      FROM partial_registrations 
      WHERE ${conditions.join(' OR ')}
      AND is_active = true
      LIMIT 1
    `;

    const { data, error } = await supabase.rpc('execute_sql', {
      query,
      params: values
    });

    if (error) {
      throw new Error(`Partial registrations check failed: ${error.message}`);
    }

    if (data && data.length > 0) {
      const existing = data[0];
      const conflictType = this.determineConflictType(existing, email, phoneNumber);
      
      return {
        isDuplicate: true,
        existingIn: 'partial_registrations',
        conflictType,
        existingUIN: existing.uin
      };
    }

    return {
      isDuplicate: false,
      existingIn: null,
      conflictType: null
    };
  }

  /**
   * Check for duplicates in Supabase Auth users
   */
  private async checkAuthUsers(
    email?: string
  ): Promise<Omit<DuplicateCheckResult, 'securityLevel' | 'riskFactors'>> {
    if (!email) {
      return {
        isDuplicate: false,
        existingIn: null,
        conflictType: null
      };
    }

    const { data, error } = await supabase.auth.admin.getUserByEmail(email);

    if (error && error.message !== 'User not found') {
      throw new Error(`Auth users check failed: ${error.message}`);
    }

    if (data?.user) {
      return {
        isDuplicate: true,
        existingIn: 'auth_users',
        conflictType: 'email'
      };
    }

    return {
      isDuplicate: false,
      existingIn: null,
      conflictType: null
    };
  }

  /**
   * Determine the type of conflict (email, phone, or both)
   */
  private determineConflictType(
    existing: any, 
    email?: string, 
    phoneNumber?: string
  ): 'email' | 'phone' | 'both' {
    const emailMatch = email && existing.email === email;
    const phoneMatch = phoneNumber && existing.phone_number === phoneNumber;

    if (emailMatch && phoneMatch) return 'both';
    if (emailMatch) return 'email';
    if (phoneMatch) return 'phone';
    
    return 'email'; // Default fallback
  }

  /**
   * Calculate security level based on risk factors
   */
  private calculateSecurityLevel(
    email?: string, 
    phoneNumber?: string, 
    riskFactors: string[] = []
  ): 'LOW' | 'MEDIUM' | 'HIGH' {
    let riskScore = 0;

    // Check for high-risk email patterns
    if (email) {
      for (const pattern of this.HIGH_RISK_PATTERNS) {
        if (pattern.test(email)) {
          riskScore += 3;
          riskFactors.push('suspicious_email_pattern');
          break;
        }
      }

      // Check for disposable email domains
      const disposableDomains = ['tempmail.org', '10minutemail.com', 'guerrillamail.com'];
      const emailDomain = email.split('@')[1]?.toLowerCase();
      if (emailDomain && disposableDomains.includes(emailDomain)) {
        riskScore += 2;
        riskFactors.push('disposable_email');
      }
    }

    // Check for suspicious phone patterns
    if (phoneNumber) {
      if (phoneNumber.length < 10 || phoneNumber.length > 15) {
        riskScore += 1;
        riskFactors.push('invalid_phone_format');
      }

      if (/^(\+?1)?[0-9]{10}$/.test(phoneNumber.replace(/\D/g, ''))) {
        // Valid US phone format - lower risk
        riskScore -= 1;
      }
    }

    // Determine security level
    if (riskScore >= 4) return 'HIGH';
    if (riskScore >= 2) return 'MEDIUM';
    return 'LOW';
  }

  /**
   * Validate registration data and determine registration type
   */
  async validateRegistration(
    data: SecureRegistrationData
  ): Promise<RegistrationValidationResult> {
    const errors: string[] = [];
    const warnings: string[] = [];
    const securityViolations: string[] = [];

    // Basic validation
    if (!data.firstName?.trim()) {
      errors.push('First name is required');
    }

    if (!data.lastName?.trim()) {
      errors.push('Last name is required');
    }

    if (!data.userType) {
      errors.push('User type is required');
    }

    if (!data.category) {
      errors.push('Category is required');
    }

    // Email and phone validation
    const hasEmail = data.email?.trim();
    const hasPhone = data.phoneNumber?.trim();

    if (!hasEmail && !hasPhone) {
      errors.push('Either email or phone number is required');
    }

    // Professional-specific validation
    if (data.userType === 'PROFESSIONAL') {
      if (!hasEmail) {
        errors.push('Email is required for professional registration');
      }
      if (!hasPhone) {
        errors.push('Phone number is required for professional registration');
      }
      if (!data.affiliateNumber?.trim()) {
        errors.push('Affiliate number is required for professional registration');
      }
    }

    // Check for duplicates
    const duplicateCheck = await this.checkForDuplicates(data.email, data.phoneNumber);

    if (duplicateCheck.isDuplicate) {
      errors.push(`Registration blocked: ${duplicateCheck.conflictType} already exists in ${duplicateCheck.existingIn}`);
      securityViolations.push('duplicate_registration_attempt');
    }

    // Security level assessment
    if (duplicateCheck.securityLevel === 'HIGH') {
      securityViolations.push('high_risk_registration');
      errors.push('Registration blocked due to security concerns');
    }

    // Determine registration type
    let registrationType: 'full' | 'partial' | 'blocked' = 'blocked';

    if (errors.length === 0) {
      if (hasEmail && hasPhone) {
        registrationType = 'full';
      } else if (hasEmail || hasPhone) {
        registrationType = 'partial';
        if (data.userType === 'PROFESSIONAL') {
          errors.push('Professionals must provide both email and phone for full registration');
          registrationType = 'blocked';
        } else {
          warnings.push('Partial registration: UINS ID will not be assigned until both email and phone are provided');
        }
      }
    }

    return {
      isValid: errors.length === 0,
      canProceed: errors.length === 0 && registrationType !== 'blocked',
      registrationType,
      errors,
      warnings,
      securityViolations,
      duplicateCheck
    };
  }

  /**
   * Log registration attempt for audit purposes
   */
  async logRegistrationAttempt(
    data: SecureRegistrationData,
    result: RegistrationValidationResult,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      const status = result.canProceed ? 'SUCCESS' : 
                    result.duplicateCheck.isDuplicate ? 'BLOCKED' : 
                    result.securityViolations.length > 0 ? 'SUSPICIOUS' : 'FAILED';

      const { error } = await supabase
        .from('registration_audit_log')
        .insert({
          email: data.email,
          phone_number: data.phoneNumber,
          user_type: data.userType,
          registration_status: status,
          failure_reason: result.errors.join('; ') || null,
          security_violations: result.securityViolations.length > 0 ? result.securityViolations : null,
          risk_level: result.duplicateCheck.securityLevel,
          ip_address: ipAddress,
          user_agent: userAgent
        });

      if (error) {
        console.error('Failed to log registration attempt:', error);
      }
    } catch (error) {
      console.error('Error logging registration attempt:', error);
    }
  }

  /**
   * Check if user can upgrade from partial to full registration
   */
  async canUpgradeToFullRegistration(
    uin: string,
    newEmail?: string,
    newPhoneNumber?: string
  ): Promise<{ canUpgrade: boolean; errors: string[] }> {
    const errors: string[] = [];

    try {
      // Get existing partial registration
      const { data: partialUser, error } = await supabase
        .from('partial_registrations')
        .select('*')
        .eq('uin', uin)
        .eq('is_active', true)
        .single();

      if (error || !partialUser) {
        errors.push('Partial registration not found');
        return { canUpgrade: false, errors };
      }

      // Determine what needs to be added
      const currentEmail = partialUser.email;
      const currentPhone = partialUser.phone_number;
      const finalEmail = newEmail || currentEmail;
      const finalPhone = newPhoneNumber || currentPhone;

      if (!finalEmail || !finalPhone) {
        errors.push('Both email and phone number are required for full registration');
        return { canUpgrade: false, errors };
      }

      // Check for duplicates with the new credentials
      const duplicateCheck = await this.checkForDuplicates(finalEmail, finalPhone);
      
      if (duplicateCheck.isDuplicate) {
        errors.push(`Cannot upgrade: ${duplicateCheck.conflictType} already exists`);
      }

      return {
        canUpgrade: errors.length === 0,
        errors
      };

    } catch (error) {
      console.error('Error checking upgrade eligibility:', error);
      return {
        canUpgrade: false,
        errors: ['System error occurred while checking upgrade eligibility']
      };
    }
  }
}

// Export singleton instance
export const duplicatePreventionService = new DuplicatePreventionService();
export default duplicatePreventionService;