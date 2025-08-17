import { supabase } from '../config/supabase';
import type { User, AuthError as SupabaseAuthError } from '@supabase/supabase-js';
import { mlmService } from './mlmService';
import { uinSystem } from '../systems/uinSystem';
import { quidSystem } from '../systems/quidSystem';
import type { MLMUserRegistrationRequest } from '../agents/mlmAgent';

export type AuthError = SupabaseAuthError;

export interface MLMSignUpData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  userType: string;
  uplineUIN?: string;
  setup2FA?: boolean;
  affiliateLink?: string;
  profession?: string;
  institution?: string;
}

export interface AuthResponse {
  user?: User | null;
  error?: AuthError | null;
  uin?: string;
  purseId?: string;
  data?: {
    mlmRegistered?: boolean;
    requiresVerification?: boolean;
  };
}

class MLMAuthService {
  /**
   * Enhanced sign up with MLM integration
   * Professionals: Immediate MLM registration with UIN and QUID purse
   * Non-professionals: Register without MLM, add to MLM after email/phone verification
   */
  async signUpWithMLM(data: MLMSignUpData): Promise<AuthResponse> {
    try {
      // Step 1: Validate MLM requirements
      const validationResult = await this.validateMLMRequirements(data);
      if (!validationResult.valid) {
        return { error: { message: validationResult.error } as AuthError };
      }

      const isProfessional = data.userType === 'professional';
      let mlmResult: any = null;
      let purseId: string | undefined;

      // Step 2: For professionals, create MLM registration immediately
      if (isProfessional) {
        const mlmRequest: MLMUserRegistrationRequest = {
          email: data.email,
          phoneNumber: data.phoneNumber,
          firstName: data.firstName,
          lastName: data.lastName,
          uplineUIN: data.uplineUIN!
        };

        // Initialize MLM user (creates UIN and validates upline)
        mlmResult = await mlmService.registerUser(mlmRequest);
        if (!mlmResult.success) {
          return { error: { message: mlmResult.error || 'Professional MLM registration failed' } as AuthError };
        }

        // Create QUID purse for professionals immediately
        try {
          const purse = await quidSystem.createPurse(mlmResult.uin, 'USD');
          purseId = purse.id;
        } catch (purseError) {
          console.error('Failed to create QUID purse for professional:', purseError);
          // Don't fail the entire registration for purse creation failure
        }
      }

      // Step 3: Create Supabase auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            full_name: `${data.firstName} ${data.lastName}`,
            first_name: data.firstName,
            last_name: data.lastName,
            user_type: data.userType,
            phone_number: data.phoneNumber,
            uin: mlmResult?.uin || '', // Only professionals get UIN immediately
            upline_uin: data.uplineUIN || '',
            setup_2fa: data.setup2FA,
            affiliate_link: data.affiliateLink,
            profession: data.profession,
            institution: data.institution,
            registration_date: new Date().toISOString(),
            mlm_registered: isProfessional // Only professionals are MLM registered immediately
          }
        }
      });

      if (authError) {
        // Rollback MLM registration if auth fails (only for professionals)
        if (isProfessional && mlmResult?.uin) {
          await this.rollbackMLMRegistration(mlmResult.uin);
        }
        return { user: null, error: authError };
      }

      return {
        user: authData.user,
        error: null,
        uin: mlmResult?.uin || '',
        purseId,
        data: {
          mlmRegistered: isProfessional,
          requiresVerification: !isProfessional
        }
      };

    } catch (error) {
      console.error('MLM sign up error:', error);
      return { error: error as AuthError };
    }
  }

  /**
   * Validate MLM requirements before registration
   */
  private async validateMLMRequirements(data: MLMSignUpData): Promise<{ valid: boolean; error?: string }> {
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
      return { valid: false, error: 'Invalid email format' };
    }

    // Validate phone number format (basic validation)
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    if (!phoneRegex.test(data.phoneNumber.replace(/[\s-()]/g, ''))) {
      return { valid: false, error: 'Invalid phone number format' };
    }

    // PROFESSIONAL REGISTRATION REQUIREMENTS
    // Professionals MUST provide a valid upline UIN from a previously registered professional
    if (data.userType === 'professional') {
      if (!data.uplineUIN) {
        return { 
          valid: false, 
          error: 'Professional registration requires a valid UNIS (ID) number from a previously registered professional. Please contact an existing professional to get their UIN.' 
        };
      }

      // Validate that the upline UIN exists and belongs to a professional
      const uplineUser = await uinSystem.getUserByUIN(data.uplineUIN);
      if (!uplineUser) {
        return { valid: false, error: 'The provided UNIS (ID) number is invalid. Please verify with your referring professional.' };
      }

      // Ensure upline is also a professional (professionals can only be referred by other professionals)
      if (uplineUser.user_type !== 'professional' && data.uplineUIN !== '1A1') {
        return { 
          valid: false, 
          error: 'Professional users can only be referred by other professionals. The provided UIN does not belong to a professional user.' 
        };
      }
    }

    // Check if email is already taken
    const emailTaken = await uinSystem.isEmailTaken(data.email);
    if (emailTaken) {
      return { valid: false, error: 'Email address is already registered' };
    }

    // Check if phone number is already taken
    const phoneTaken = await uinSystem.isPhoneTaken(data.phoneNumber);
    if (phoneTaken) {
      return { valid: false, error: 'Phone number is already registered' };
    }

    // Validate upline UIN if provided (for non-professionals)
    if (data.uplineUIN && data.userType !== 'professional') {
      const uplineExists = await uinSystem.getUserByUIN(data.uplineUIN);
      if (!uplineExists) {
        return { valid: false, error: 'Invalid upline UIN provided' };
      }
    }

    return { valid: true };
  }

  /**
   * Rollback MLM registration in case of auth failure
   */
  private async rollbackMLMRegistration(uin: string): Promise<void> {
    try {
      // Remove user from UIN system
      // Note: This would require implementing a deleteUser method in uinSystem
      console.warn(`MLM rollback needed for UIN: ${uin}`);
      // TODO: Implement proper rollback mechanism
    } catch (error) {
      console.error('Failed to rollback MLM registration:', error);
    }
  }

  /**
   * Get user MLM information
   */
  async getUserMLMInfo(uin: string) {
    try {
      const user = await uinSystem.getUserByUIN(uin);
      if (!user) {
        return null;
      }

      const stats = await mlmService.getUserStats(uin);
      const purses = await quidSystem.getUserPurses(uin);

      return {
        user,
        stats,
        purses
      };
    } catch (error) {
      console.error('Error getting user MLM info:', error);
      return null;
    }
  }

  /**
   * Check if user has completed MLM setup
   */
  async isMLMSetupComplete(userId: string): Promise<boolean> {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('uin, mlm_registered')
        .eq('id', userId)
        .single();

      return !!(profile?.uin && profile?.mlm_registered);
    } catch (error) {
      console.error('Error checking MLM setup:', error);
      return false;
    }
  }

  /**
   * Complete MLM setup for existing users
   */
  async completeMLMSetup(userId: string, data: Omit<MLMSignUpData, 'email' | 'password'>): Promise<{ success: boolean; error?: string; uin?: string }> {
    try {
      // Get user email from auth
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || user.id !== userId) {
        return { success: false, error: 'Unauthorized' };
      }

      // Create MLM registration request
      const mlmRequest: MLMUserRegistrationRequest = {
        email: user.email!,
        phoneNumber: data.phoneNumber,
        firstName: data.firstName,
        lastName: data.lastName,
        uplineUIN: data.uplineUIN
      };

      // Register with MLM system
      const mlmResult = await mlmService.registerUser(mlmRequest);
      if (!mlmResult.success) {
        return { success: false, error: mlmResult.error };
      }

      // Update user metadata
      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          phone_number: data.phoneNumber,
          uin: mlmResult.uin,
          upline_uin: data.uplineUIN,
          mlm_registered: true,
          mlm_setup_date: new Date().toISOString()
        }
      });

      if (updateError) {
        await this.rollbackMLMRegistration(mlmResult.uin!);
        return { success: false, error: updateError.message };
      }

      // Create QUID purse
      try {
        await quidSystem.createPurse(mlmResult.uin!, 'USD');
      } catch (purseError) {
        console.error('Failed to create QUID purse during setup:', purseError);
      }

      return { success: true, uin: mlmResult.uin };
    } catch (error) {
      console.error('Error completing MLM setup:', error);
      return { success: false, error: 'Setup failed' };
    }
  }
}

export const mlmAuthService = new MLMAuthService();