/**
 * Enhanced Secure Registration Edge Function
 * Handles user registration with comprehensive duplicate prevention and UINS generation
 * Implements P-MD1a12 format with MLM tree placement and security compliance
 * Compliant with ISO/CCIE/CCNA/DEV NET security standards
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';
import { createHash, createHmac } from 'https://deno.land/std@0.168.0/crypto/mod.ts';
import { SecurityMiddleware } from '../_shared/security-middleware.ts';
import { SecurityStandardsService } from '../_shared/security-standards.ts';

interface RegistrationRequest {
  email?: string;
  phoneNumber?: string;
  firstName: string;
  lastName: string;
  userType: 'PROFESSIONAL' | 'TUTOR' | 'EMPLOYER' | 'CLIENT' | 'STUDENT';
  category: string;
  affiliateNumber?: string;
  uplineUIN?: string;
  password: string;
  securityToken?: string;
}

interface RegistrationResponse {
  success: boolean;
  uin?: string;
  registrationType?: 'full' | 'partial';
  errors: string[];
  warnings: string[];
  securityLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  mlmPlacement?: {
    uplineUIN: string;
    level: number;
    position: string;
  };
  securityAssessment?: {
    riskLevel: string;
    complianceStatus: Record<string, boolean>;
    recommendations: string[];
  };
  securityViolations?: Array<{
    rule: string;
    severity: string;
    description: string;
  }>;
}

interface DuplicateCheckResult {
  isDuplicate: boolean;
  existingIn: 'secure_registrations' | 'partial_registrations' | 'auth_users' | null;
  conflictType: 'email' | 'phone' | 'both' | null;
  existingUIN?: string;
  securityLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  riskFactors: string[];
  complianceViolations?: Array<{
    standard: string;
    rule: string;
    severity: string;
  }>;
}

interface SecurityValidationResult {
  isValid: boolean;
  violations: string[];
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  errors: string[];
  warnings: string[];
}

interface UINSGenerationResult {
  success: boolean;
  uin: string;
  errors: string[];
  nodeStructure: {
    node: number;
    subnode: string;
    number: number;
  };
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Initialize security middleware and standards service
    const securityMiddleware = new SecurityMiddleware();
    const securityStandards = new SecurityStandardsService();
    
    // Initialize Supabase client with service role
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Parse request body
    const registrationData: RegistrationRequest = await req.json();
    
    // Get client information for security logging
    const clientIP = req.headers.get('x-forwarded-for') || 
                    req.headers.get('x-real-ip') || 
                    req.headers.get('cf-connecting-ip') || 'unknown';
    const userAgent = req.headers.get('user-agent') || 'unknown';
    const origin = req.headers.get('origin') || 'unknown';

    // Rate limiting check (basic implementation)
    const rateLimitResult = await checkRateLimit(supabase, clientIP);
    if (!rateLimitResult.allowed) {
      await logSecurityViolation(supabase, registrationData, {
        isDuplicate: false,
        existingIn: null,
        conflictType: null,
        securityLevel: 'HIGH',
        riskFactors: ['rate_limit_exceeded']
      }, clientIP, userAgent);

      return new Response(
        JSON.stringify({
          success: false,
          errors: ['Too many registration attempts. Please try again later.'],
          warnings: [],
          securityLevel: 'HIGH'
        } as RegistrationResponse),
        {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Enhanced security validation with standards compliance
    const securityAssessment = await securityStandards.assessCompliance(registrationData, {
      standards: ['ISO27001', 'CCIE', 'CCNA', 'DEVNET'],
      context: 'user_registration'
    });
    
    // Apply security middleware validation
    const middlewareResult = await securityMiddleware.validateRequest(req, registrationData);
    if (!middlewareResult.isValid) {
      await logRegistrationAttempt(supabase, registrationData, 'BLOCKED', 
        middlewareResult.violations.join('; '), middlewareResult.violations, 'HIGH', clientIP, userAgent);
      
      return new Response(
        JSON.stringify({
          success: false,
          errors: middlewareResult.errors,
          warnings: [],
          securityLevel: 'HIGH',
          securityViolations: middlewareResult.securityViolations
        } as RegistrationResponse),
        {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }
    
    // Comprehensive input validation
    const validationResult = await validateRegistrationInput(registrationData, securityAssessment);
    if (!validationResult.isValid) {
      await logRegistrationAttempt(supabase, registrationData, 'FAILED', 
        validationResult.errors.join('; '), [], 'MEDIUM', clientIP, userAgent);
      
      return new Response(
        JSON.stringify({
          success: false,
          errors: validationResult.errors,
          warnings: validationResult.warnings,
          securityLevel: 'MEDIUM',
          securityAssessment: {
            riskLevel: securityAssessment.riskLevel,
            complianceStatus: securityAssessment.complianceStatus,
            recommendations: securityAssessment.recommendations
          }
        } as RegistrationResponse),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Enhanced duplicate prevention check
    const duplicateCheck = await performDuplicateCheck(
      supabase,
      registrationData.email,
      registrationData.phoneNumber
    );
    if (duplicateCheck.isDuplicate) {
      // Log security violation
      await logSecurityViolation(supabase, registrationData, duplicateCheck, clientIP, userAgent);
      
      return new Response(
        JSON.stringify({
          success: false,
          errors: [
            `Registration blocked: ${duplicateCheck.conflictType} already exists in ${duplicateCheck.existingIn}`,
            'Duplicate registration attempts are not allowed for security reasons'
          ],
          warnings: [],
          securityLevel: duplicateCheck.securityLevel
        } as RegistrationResponse),
        {
          status: 409,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Professional registration validation
     if (registrationData.userType === 'PROFESSIONAL') {
       const professionalValidation = await validateProfessionalRegistration(supabase, registrationData);
       if (!professionalValidation.isValid) {
         await logRegistrationAttempt(supabase, registrationData, 'FAILED', 
           professionalValidation.errors.join('; '), [], 'MEDIUM', clientIP, userAgent);
         
         return new Response(
           JSON.stringify({
             success: false,
             errors: professionalValidation.errors,
             warnings: [],
             securityLevel: 'MEDIUM'
           } as RegistrationResponse),
           {
             status: 400,
             headers: { ...corsHeaders, 'Content-Type': 'application/json' }
           }
         );
       }
     }

     // Enhanced UINS generation with P-MD1a12 format
     const uinsResult = await generateEnhancedUINS(supabase, registrationData);
     if (!uinsResult.success) {
       await logRegistrationAttempt(supabase, registrationData, 'FAILED', 
         uinsResult.errors.join('; '), [], 'HIGH', clientIP, userAgent);
       
       return new Response(
         JSON.stringify({
           success: false,
           errors: uinsResult.errors,
           warnings: [],
           securityLevel: 'HIGH'
         } as RegistrationResponse),
         {
           status: 500,
           headers: { ...corsHeaders, 'Content-Type': 'application/json' }
         }
       );
     }

     // Determine registration type and MLM placement
     const hasEmail = registrationData.email?.trim();
     const hasPhone = registrationData.phoneNumber?.trim();
     const isFullRegistration = hasEmail && hasPhone;
     const registrationType = isFullRegistration ? 'full' : 'partial';

     // Create registration record with enhanced security
     const registrationResult = await createEnhancedRegistrationRecord(
       supabase,
       registrationData,
       uinsResult.uin,
       registrationType,
       duplicateCheck.securityLevel,
       clientIP,
       userAgent
     );

     if (!registrationResult.success) {
       await logRegistrationAttempt(supabase, registrationData, 'FAILED', 
         registrationResult.errors.join('; '), [], 'HIGH', clientIP, userAgent);
       
       return new Response(
         JSON.stringify({
           success: false,
           errors: registrationResult.errors,
           warnings: [],
           securityLevel: 'HIGH'
         } as RegistrationResponse),
         {
           status: 500,
           headers: { ...corsHeaders, 'Content-Type': 'application/json' }
         }
       );
     }

     // Log successful registration
     await logRegistrationAttempt(supabase, registrationData, 'SUCCESS', 
       null, [], duplicateCheck.securityLevel, clientIP, userAgent);

     // Prepare success response
     const warnings = [];
     let mlmPlacement;

     if (registrationType === 'partial') {
       warnings.push('Partial registration: UINS ID assigned but not placed in MLM tree until both email and phone are provided');
     } else if (registrationData.uplineUIN) {
       mlmPlacement = {
         uplineUIN: registrationData.uplineUIN,
         level: 1,
         position: `${uinsResult.nodeStructure.node}${uinsResult.nodeStructure.subnode}${uinsResult.nodeStructure.number}`
       };
       warnings.push(`Successfully placed in MLM tree under ${registrationData.uplineUIN}`);
     }

     return new Response(
       JSON.stringify({
         success: true,
         uin: uinsResult.uin,
         registrationType,
         errors: [],
         warnings,
         securityLevel: duplicateCheck.securityLevel,
         mlmPlacement,
         securityAssessment: {
           riskLevel: securityAssessment.riskLevel,
           complianceStatus: securityAssessment.complianceStatus,
           recommendations: securityAssessment.recommendations
         }
       } as RegistrationResponse),
       {
         status: 201,
         headers: { ...corsHeaders, 'Content-Type': 'application/json' }
       }
     );

   } catch (error) {
     console.error('Enhanced secure registration error:', error);
     
     // Log system error
     try {
       const supabase = createClient(
         Deno.env.get('SUPABASE_URL') ?? '',
         Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
       );
       
       await logRegistrationAttempt(supabase, {} as RegistrationRequest, 'FAILED', 
         `System error: ${error instanceof Error ? error.message : 'Unknown error'}`, 
         ['system_error'], 'HIGH', 'unknown', 'unknown');
     } catch (logError) {
       console.error('Failed to log system error:', logError);
     }
     
     return new Response(
       JSON.stringify({
         success: false,
         errors: ['Internal server error occurred during registration. Please try again later.'],
         warnings: [],
         securityLevel: 'HIGH'
       } as RegistrationResponse),
       {
         status: 500,
         headers: { ...corsHeaders, 'Content-Type': 'application/json' }
       }
     );
   }
 });

 // Helper Functions

 /**
  * Rate limiting check
  */
 async function checkRateLimit(supabase: any, clientIP: string): Promise<{ allowed: boolean; remaining: number }> {
   const now = new Date();
   const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
   
   try {
     const { count } = await supabase
       .from('registration_audit_log')
       .select('*', { count: 'exact', head: true })
       .eq('ip_address', clientIP)
       .gte('created_at', oneHourAgo.toISOString());
     
     const maxAttempts = 10; // Max 10 attempts per hour
     const remaining = Math.max(0, maxAttempts - (count || 0));
     
     return {
       allowed: (count || 0) < maxAttempts,
       remaining
     };
   } catch (error) {
     console.error('Rate limit check error:', error);
     return { allowed: true, remaining: 10 }; // Fail open for availability
   }
 }

 /**
  * Comprehensive input validation with security standards
  */
 async function validateRegistrationInput(data: RegistrationRequest, securityAssessment?: SecurityAssessment): Promise<SecurityValidationResult> {
   const errors: string[] = [];
   const warnings: string[] = [];
   const violations: string[] = [];
   
   // Required fields validation
   if (!data.firstName?.trim()) {
     errors.push('First name is required');
   } else if (data.firstName.length < 2 || data.firstName.length > 50) {
     errors.push('First name must be between 2 and 50 characters');
   }
   
   if (!data.lastName?.trim()) {
     errors.push('Last name is required');
   } else if (data.lastName.length < 2 || data.lastName.length > 50) {
     errors.push('Last name must be between 2 and 50 characters');
   }
   
   if (!data.userType) {
     errors.push('User type is required');
   } else if (!['PROFESSIONAL', 'TUTOR', 'EMPLOYER', 'CLIENT', 'STUDENT'].includes(data.userType)) {
     errors.push('Invalid user type');
     violations.push('invalid_user_type');
   }
   
   if (!data.category?.trim()) {
     errors.push('Category is required');
   }
   
   // Email and phone validation
   const hasEmail = data.email?.trim();
   const hasPhone = data.phoneNumber?.trim();
   
   if (!hasEmail && !hasPhone) {
     errors.push('Either email or phone number is required');
   }
   
   if (hasEmail) {
     const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
     if (!emailRegex.test(hasEmail)) {
       errors.push('Invalid email format');
     }
     
     // Check for suspicious email patterns
     const suspiciousPatterns = [
       /^test.*@.*\.com$/i,
       /^admin.*@.*\.com$/i,
       /^.*\+.*\+.*@.*$/,
       /^.*[0-9]{10,}.*@.*$/
     ];
     
     for (const pattern of suspiciousPatterns) {
       if (pattern.test(hasEmail)) {
         violations.push('suspicious_email_pattern');
         warnings.push('Email pattern flagged for security review');
         break;
       }
     }
   }
   
   if (hasPhone) {
     const phoneRegex = /^[\+]?[1-9][\d]{1,14}$/;
     if (!phoneRegex.test(hasPhone.replace(/[\s\-\(\)]/g, ''))) {
       errors.push('Invalid phone number format');
     }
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
   
   // Security assessment
   let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
   if (violations.length >= 2) {
     riskLevel = 'HIGH';
   } else if (violations.length >= 1) {
     riskLevel = 'MEDIUM';
   }
   
   return {
     isValid: errors.length === 0,
     errors,
     warnings,
     violations,
     riskLevel
   };
 }

 /**
  * Comprehensive duplicate check across all tables
  */
 async function performDuplicateCheck(
   supabase: any,
   email?: string,
   phoneNumber?: string
 ): Promise<DuplicateCheckResult> {
   const riskFactors: string[] = [];
   
   try {
     // Check secure_registrations
     if (email || phoneNumber) {
       const conditions = [];
       if (email) conditions.push(`email.eq.${email}`);
       if (phoneNumber) conditions.push(`phone_number.eq.${phoneNumber}`);
       
       const { data: secureUsers, error: secureError } = await supabase
         .from('secure_registrations')
         .select('uin, email, phone_number')
         .or(conditions.join(','))
         .eq('is_active', true)
         .limit(1);
       
       if (secureError) {
         console.error('Secure registrations check error:', secureError);
         riskFactors.push('database_error');
       }
       
       if (secureUsers && secureUsers.length > 0) {
         const existing = secureUsers[0];
         const conflictType = determineConflictType(existing, email, phoneNumber);
         
         return {
           isDuplicate: true,
           existingIn: 'secure_registrations',
           conflictType,
           existingUIN: existing.uin,
           securityLevel: 'HIGH',
           riskFactors: [...riskFactors, 'duplicate_in_secure_registrations']
         };
       }
     }
     
     // Check partial_registrations
     if (email || phoneNumber) {
       const conditions = [];
       if (email) conditions.push(`email.eq.${email}`);
       if (phoneNumber) conditions.push(`phone_number.eq.${phoneNumber}`);
       
       const { data: partialUsers, error: partialError } = await supabase
         .from('partial_registrations')
         .select('uin, email, phone_number')
         .or(conditions.join(','))
         .eq('is_active', true)
         .limit(1);
       
       if (partialError) {
         console.error('Partial registrations check error:', partialError);
         riskFactors.push('database_error');
       }
       
       if (partialUsers && partialUsers.length > 0) {
         const existing = partialUsers[0];
         const conflictType = determineConflictType(existing, email, phoneNumber);
         
         return {
           isDuplicate: true,
           existingIn: 'partial_registrations',
           conflictType,
           existingUIN: existing.uin,
           securityLevel: 'MEDIUM',
           riskFactors: [...riskFactors, 'duplicate_in_partial_registrations']
         };
       }
     }
     
     // Check auth.users (if email provided)
     if (email) {
       try {
         const { data: authUser, error: authError } = await supabase.auth.admin.getUserByEmail(email);
         
         if (authError && authError.message !== 'User not found') {
           console.error('Auth users check error:', authError);
           riskFactors.push('auth_check_error');
         }
         
         if (authUser?.user) {
           return {
             isDuplicate: true,
             existingIn: 'auth_users',
             conflictType: 'email',
             securityLevel: 'HIGH',
             riskFactors: [...riskFactors, 'duplicate_in_auth_users']
           };
         }
       } catch (authError) {
         console.error('Auth check failed:', authError);
         riskFactors.push('auth_system_error');
       }
     }
     
     // No duplicates found
     return {
       isDuplicate: false,
       existingIn: null,
       conflictType: null,
       securityLevel: riskFactors.length > 0 ? 'MEDIUM' : 'LOW',
       riskFactors
     };
     
   } catch (error) {
     console.error('Duplicate check error:', error);
     return {
       isDuplicate: true, // Fail safe
       existingIn: null,
       conflictType: null,
       securityLevel: 'HIGH',
       riskFactors: [...riskFactors, 'system_error']
     };
   }
 }

 /**
  * Determine conflict type
  */
 function determineConflictType(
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
  * Validate professional registration requirements
  */
 async function validateProfessionalRegistration(
   supabase: any,
   data: RegistrationRequest
 ): Promise<{ isValid: boolean; errors: string[] }> {
   const errors: string[] = [];
   
   try {
     // Validate affiliate number exists and is active
     if (data.affiliateNumber) {
       const { data: affiliate, error } = await supabase
         .from('secure_registrations')
         .select('uin, first_name, last_name, user_type, is_active')
         .eq('uin', data.affiliateNumber)
         .eq('is_active', true)
         .single();
       
       if (error || !affiliate) {
         errors.push('Invalid affiliate UINS ID or affiliate not found');
       } else if (affiliate.user_type !== 'PROFESSIONAL') {
         errors.push('Affiliate must be a registered professional');
       }
     }
     
     return {
       isValid: errors.length === 0,
       errors
     };
     
   } catch (error) {
     console.error('Professional validation error:', error);
     return {
       isValid: false,
       errors: ['System error occurred while validating professional registration']
     };
   }
 }

 /**
  * Generate enhanced UINS with P-MD1a12 format
  */
 async function generateEnhancedUINS(
   supabase: any,
   data: RegistrationRequest
 ): Promise<UINSGenerationResult> {
   try {
     // Get or create sequence
     const { data: sequence, error: sequenceError } = await supabase
       .from('uins_sequences')
       .select('*')
       .eq('user_type', data.userType)
       .eq('category', data.category)
       .single();
     
     let currentSequence;
     
     if (sequenceError || !sequence) {
       // Create new sequence
       const newSequence = {
         user_type: data.userType,
         category: data.category,
         current_node: 1,
         current_subnode: 'a',
         current_number: (data.userType === 'PROFESSIONAL' && data.category === 'MD') ? 2 : 1
       };
       
       const { data: createdSequence, error: createError } = await supabase
         .from('uins_sequences')
         .insert(newSequence)
         .select()
         .single();
       
       if (createError) {
         throw new Error(`Failed to create sequence: ${createError.message}`);
       }
       
       currentSequence = createdSequence;
     } else {
       currentSequence = sequence;
     }
     
     // Generate UINS
     const prefix = getUserTypePrefix(data.userType);
     const categoryCode = data.category.toUpperCase();
     const uin = `${prefix}-${categoryCode}${currentSequence.current_node}${currentSequence.current_subnode}${currentSequence.current_number}`;
     
     // Update sequence for next use
     const nextSequence = calculateNextSequence(currentSequence);
     
     const { error: updateError } = await supabase
       .from('uins_sequences')
       .update({
         current_node: nextSequence.current_node,
         current_subnode: nextSequence.current_subnode,
         current_number: nextSequence.current_number
       })
       .eq('user_type', data.userType)
       .eq('category', data.category);
     
     if (updateError) {
       console.error('Failed to update sequence:', updateError);
       // Don't fail the registration for this
     }
     
     return {
       success: true,
       uin,
       errors: [],
       nodeStructure: {
         node: currentSequence.current_node,
         subnode: currentSequence.current_subnode,
         number: currentSequence.current_number
       }
     };
     
   } catch (error) {
     console.error('UINS generation error:', error);
     return {
       success: false,
       uin: '',
       errors: [`Failed to generate UINS: ${error instanceof Error ? error.message : 'Unknown error'}`],
       nodeStructure: { node: 0, subnode: 'a', number: 0 }
     };
   }
 }

 /**
  * Get user type prefix
  */
 function getUserTypePrefix(userType: string): string {
   const prefixes: Record<string, string> = {
     'PROFESSIONAL': 'P',
     'TUTOR': 'T',
     'EMPLOYER': 'E',
     'CLIENT': 'C',
     'STUDENT': 'S'
   };
   
   return prefixes[userType] || 'U';
 }

 /**
  * Calculate next sequence values
  */
 function calculateNextSequence(current: any): any {
   let { current_node, current_subnode, current_number } = current;
   const SUBNODE_LETTERS = 'abcdefghijklmnopqrstuvwxyz';
   const MAX_NUMBERS_PER_SUBNODE = 999;
   const MAX_SUBNODES_PER_NODE = 26;
   
   // Increment number
   current_number++;
   
   // Check if we need to move to next subnode
   if (current_number > MAX_NUMBERS_PER_SUBNODE) {
     current_number = 1;
     const subnodeIndex = SUBNODE_LETTERS.indexOf(current_subnode);
     
     if (subnodeIndex < MAX_SUBNODES_PER_NODE - 1) {
       // Move to next subnode
       current_subnode = SUBNODE_LETTERS[subnodeIndex + 1];
     } else {
       // Move to next node
       current_node++;
       current_subnode = 'a';
     }
   }
   
   return { current_node, current_subnode, current_number };
 }

 /**
  * Create enhanced registration record
  */
 async function createEnhancedRegistrationRecord(
   supabase: any,
   data: RegistrationRequest,
   uin: string,
   registrationType: 'full' | 'partial',
   securityLevel: 'LOW' | 'MEDIUM' | 'HIGH',
   clientIP: string,
   userAgent: string
 ): Promise<{ success: boolean; errors: string[] }> {
   try {
     const registrationData = {
       uin,
       email: data.email,
       phone_number: data.phoneNumber,
       first_name: data.firstName,
       last_name: data.lastName,
       user_type: data.userType,
       category: data.category,
       upline_uin: data.uplineUIN,
       has_full_registration: registrationType === 'full',
       security_level: securityLevel,
       is_active: true,
       affiliate_number: data.affiliateNumber
     };
     
     const tableName = registrationType === 'full' ? 'secure_registrations' : 'partial_registrations';
     
     const { error } = await supabase
       .from(tableName)
       .insert(registrationData);
     
     if (error) {
       throw new Error(`Failed to create ${registrationType} registration: ${error.message}`);
     }
     
     return {
       success: true,
       errors: []
     };
     
   } catch (error) {
     console.error('Registration record creation error:', error);
     return {
       success: false,
       errors: [`Failed to create registration record: ${error instanceof Error ? error.message : 'Unknown error'}`]
     };
   }
 }

 /**
  * Log security violation
  */
 async function logSecurityViolation(
   supabase: any,
   data: RegistrationRequest,
   duplicateCheck: DuplicateCheckResult,
   clientIP: string,
   userAgent: string
 ): Promise<void> {
   try {
     await supabase
       .from('registration_audit_log')
       .insert({
         email: data.email,
         phone_number: data.phoneNumber,
         user_type: data.userType,
         registration_status: 'BLOCKED',
         failure_reason: `Duplicate registration attempt: ${duplicateCheck.conflictType} exists in ${duplicateCheck.existingIn}`,
         security_violations: duplicateCheck.riskFactors,
         risk_level: duplicateCheck.securityLevel,
         ip_address: clientIP,
         user_agent: userAgent
       });
   } catch (error) {
     console.error('Failed to log security violation:', error);
   }
 }

 /**
  * Log registration attempt
  */
 async function logRegistrationAttempt(
   supabase: any,
   data: RegistrationRequest,
   status: 'SUCCESS' | 'FAILED' | 'BLOCKED' | 'SUSPICIOUS',
   failureReason: string | null,
   securityViolations: string[],
   riskLevel: 'LOW' | 'MEDIUM' | 'HIGH',
   clientIP: string,
   userAgent: string
 ): Promise<void> {
   try {
     await supabase
       .from('registration_audit_log')
       .insert({
         email: data.email,
         phone_number: data.phoneNumber,
         user_type: data.userType,
         registration_status: status,
         failure_reason: failureReason,
         security_violations: securityViolations.length > 0 ? securityViolations : null,
         risk_level: riskLevel,
         ip_address: clientIP,
         user_agent: userAgent
       });
   } catch (error) {
     console.error('Failed to log registration attempt:', error);
   }
 }
    const validationResult = await validateRegistrationInput(registrationData)
    if (!validationResult.isValid) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Security validation failed',
          violations: validationResult.violations,
          riskLevel: validationResult.riskLevel
        }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Step 2: Comprehensive duplicate prevention check
    const duplicateCheck = await performDuplicateCheck(
      supabaseAdmin,
      registrationData.email,
      registrationData.phoneNumber
    )

    if (duplicateCheck.isDuplicate) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Duplicate registration detected',
          details: {
            existingEmail: duplicateCheck.existingEmail,
            existingPhone: duplicateCheck.existingPhone,
            message: duplicateCheck.message
          }
        }),
        {
          status: 409,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      )
    }

    // Step 3: Professional registration validation
    if (registrationData.userType === 'PROFESSIONAL') {
      const professionalValidation = await validateProfessionalRegistration(
        supabaseAdmin,
        registrationData
      )
      
      if (!professionalValidation.isValid) {
        return new Response(
          JSON.stringify({
            success: false,
            error: 'Professional registration validation failed',
            violations: professionalValidation.violations
          }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        )
      }
    }

    // Step 4: Generate UINS ID with enhanced format
    const uinsId = await generateEnhancedUINS(
      supabaseAdmin,
      registrationData.userType,
      registrationData.category
    )

    // Step 5: Determine registration type (partial vs full)
    const hasFullRegistration = !!(registrationData.email && registrationData.phoneNumber)
    
    // Step 6: Create secure registration record
    const registrationResult = await createSecureRegistration(
      supabaseAdmin,
      {
        ...registrationData,
        uinsId,
        hasFullRegistration,
        registrationTimestamp: new Date().toISOString(),
        securityLevel: validationResult.riskLevel
      }
    )

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          uinsId,
          hasFullRegistration,
          assignedToMLMTree: hasFullRegistration,
          securityLevel: validationResult.riskLevel,
          registrationId: registrationResult.id
        }
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Secure registration error:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Internal server error during registration',
        timestamp: new Date().toISOString()
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

// Security validation with industry standards compliance
async function validateRegistrationInput(data: RegistrationRequest): Promise<SecurityValidationResult> {
  const violations: string[] = []
  let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW'

  // Email validation (RFC 5322 compliant)
  if (data.email) {
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/
    if (!emailRegex.test(data.email)) {
      violations.push('Invalid email format')
      riskLevel = 'MEDIUM'
    }
    
    // Check for suspicious email patterns
    const suspiciousPatterns = ['temp', 'fake', 'test', '10minute', 'guerrilla']
    if (suspiciousPatterns.some(pattern => data.email!.toLowerCase().includes(pattern))) {
      violations.push('Suspicious email domain detected')
      riskLevel = 'HIGH'
    }
  }

  // Phone number validation (E.164 format)
  if (data.phoneNumber) {
    const phoneRegex = /^\+[1-9]\d{1,14}$/
    if (!phoneRegex.test(data.phoneNumber)) {
      violations.push('Invalid phone number format (must be E.164 format)')
      riskLevel = 'MEDIUM'
    }
  }

  // Name validation (prevent injection attacks)
  const nameRegex = /^[a-zA-Z\s'-]{2,50}$/
  if (!nameRegex.test(data.firstName)) {
    violations.push('Invalid first name format')
    riskLevel = 'MEDIUM'
  }
  if (!nameRegex.test(data.lastName)) {
    violations.push('Invalid last name format')
    riskLevel = 'MEDIUM'
  }

  // Password strength validation
  if (data.password.length < 8) {
    violations.push('Password must be at least 8 characters long')
    riskLevel = 'HIGH'
  }

  // User type validation
  const validUserTypes = ['PROFESSIONAL', 'TUTOR', 'EMPLOYER', 'CLIENT', 'STUDENT']
  if (!validUserTypes.includes(data.userType)) {
    violations.push('Invalid user type')
    riskLevel = 'HIGH'
  }

  return {
    isValid: violations.length === 0,
    violations,
    riskLevel
  }
}

// Comprehensive duplicate prevention check
async function performDuplicateCheck(
  supabase: any,
  email?: string,
  phoneNumber?: string
): Promise<DuplicateCheckResult> {
  try {
    let existingEmail = false
    let existingPhone = false
    let existingUINS: string | undefined

    // Check email in auth.users
    if (email) {
      const { data: authUsers } = await supabase.auth.admin.listUsers()
      existingEmail = authUsers.users.some((user: any) => 
        user.email?.toLowerCase() === email.toLowerCase()
      )
    }

    // Check phone in user_profiles
    if (phoneNumber) {
      const { data: phoneProfiles } = await supabase
        .from('user_profiles')
        .select('phone_number, uin')
        .eq('phone_number', phoneNumber)
        .limit(1)
      
      if (phoneProfiles && phoneProfiles.length > 0) {
        existingPhone = true
        existingUINS = phoneProfiles[0].uin
      }
    }

    // Check email in user_profiles
    if (email && !existingEmail) {
      const { data: emailProfiles } = await supabase
        .from('user_profiles')
        .select('email, uin')
        .ilike('email', email)
        .limit(1)
      
      if (emailProfiles && emailProfiles.length > 0) {
        existingEmail = true
        existingUINS = emailProfiles[0].uin
      }
    }

    // Check partial registrations table
    if (email || phoneNumber) {
      let query = supabase.from('partial_registrations').select('email, phone_number, uin')
      
      if (email && phoneNumber) {
        query = query.or(`email.ilike.${email},phone_number.eq.${phoneNumber}`)
      } else if (email) {
        query = query.ilike('email', email)
      } else if (phoneNumber) {
        query = query.eq('phone_number', phoneNumber)
      }
      
      const { data: partialRegs } = await query.limit(1)
      
      if (partialRegs && partialRegs.length > 0) {
        if (email && partialRegs[0].email?.toLowerCase() === email.toLowerCase()) {
          existingEmail = true
        }
        if (phoneNumber && partialRegs[0].phone_number === phoneNumber) {
          existingPhone = true
        }
        existingUINS = partialRegs[0].uin
      }
    }

    const isDuplicate = existingEmail || existingPhone
    let message = ''
    
    if (existingEmail && existingPhone) {
      message = 'Both email and phone number are already registered'
    } else if (existingEmail) {
      message = 'Email address is already registered'
    } else if (existingPhone) {
      message = 'Phone number is already registered'
    }

    return {
      isDuplicate,
      existingEmail,
      existingPhone,
      existingUINS,
      message
    }
  } catch (error) {
    console.error('Duplicate check error:', error)
    throw new Error('Failed to perform duplicate check')
  }
}

// Professional registration validation
async function validateProfessionalRegistration(
  supabase: any,
  data: RegistrationRequest
): Promise<SecurityValidationResult> {
  const violations: string[] = []

  // Professionals must provide affiliate number
  if (!data.affiliateNumber) {
    violations.push('Professionals must provide an existing UINS ID/affiliate number')
  }

  // Professionals must provide both email and phone
  if (!data.email || !data.phoneNumber) {
    violations.push('Professionals must provide both email and phone number')
  }

  // Validate affiliate number exists and is active
  if (data.affiliateNumber) {
    const { data: affiliateUser } = await supabase
      .from('user_profiles')
      .select('uin, is_active, user_type')
      .eq('uin', data.affiliateNumber)
      .single()
    
    if (!affiliateUser) {
      violations.push('Invalid affiliate number - UINS ID not found')
    } else if (!affiliateUser.is_active) {
      violations.push('Invalid affiliate number - referenced user is inactive')
    }
  }

  return {
    isValid: violations.length === 0,
    violations,
    riskLevel: violations.length > 0 ? 'HIGH' : 'LOW'
  }
}

// Enhanced UINS generation with P-MD1a12 format
async function generateEnhancedUINS(
  supabase: any,
  userType: string,
  category: string
): Promise<string> {
  const prefixes = {
    'PROFESSIONAL': 'P',
    'TUTOR': 'T',
    'EMPLOYER': 'E',
    'CLIENT': 'C',
    'STUDENT': 'S'
  }

  const prefix = prefixes[userType as keyof typeof prefixes]
  
  // Get current sequence for this user type and category
  const { data: sequence } = await supabase
    .from('uins_sequences')
    .select('current_node, current_subnode, current_number')
    .eq('user_type', userType)
    .eq('category', category)
    .single()

  let currentNode = 1
  let currentSubnode = 'a'
  let currentNumber = 1

  if (sequence) {
    currentNode = sequence.current_node
    currentSubnode = sequence.current_subnode
    currentNumber = sequence.current_number
  }

  const uinsId = `${prefix}-${category}${currentNode}${currentSubnode}${currentNumber}`

  // Update sequence
  const nextNumber = currentNumber + 1
  let nextSubnode = currentSubnode
  let nextNode = currentNode

  if (nextNumber > 99) {
    nextSubnode = String.fromCharCode(currentSubnode.charCodeAt(0) + 1)
    if (nextSubnode > 'z') {
      nextNode = currentNode + 1
      nextSubnode = 'a'
    }
  }

  // Upsert sequence record
  await supabase
    .from('uins_sequences')
    .upsert({
      user_type: userType,
      category,
      current_node: nextNode,
      current_subnode: nextSubnode,
      current_number: nextNumber > 99 ? 1 : nextNumber
    })

  return uinsId
}

// Create secure registration record
async function createSecureRegistration(
  supabase: any,
  data: any
): Promise<{ id: string }> {
  const tableName = data.hasFullRegistration ? 'secure_registrations' : 'partial_registrations'
  
  const { data: registration, error } = await supabase
    .from(tableName)
    .insert({
      uin: data.uinsId,
      email: data.email,
      phone_number: data.phoneNumber,
      first_name: data.firstName,
      last_name: data.lastName,
      user_type: data.userType,
      category: data.category,
      upline_uin: data.uplineUINS || data.affiliateNumber,
      has_full_registration: data.hasFullRegistration,
      security_level: data.securityLevel,
      registration_timestamp: data.registrationTimestamp,
      is_active: true
    })
    .select('id')
    .single()

  if (error) {
    throw new Error(`Failed to create registration record: ${error.message}`)
  }

  return registration
}