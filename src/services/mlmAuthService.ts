import { supabase } from '../config/supabase';
import type { User, AuthError as SupabaseAuthError } from '@supabase/supabase-js';
import { mlmService } from './mlm/mlmService';
import { uinSystem } from './mlm/uinSystem';
import { quidSystem } from './mlm/quidSystem';
import { userTypeValidationService } from './userTypeValidationService';
import { UserType, ProfessionType } from './uinsSystem';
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

export interface EnhancedMLMSignUpData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  userType: UserType;
  profession?: ProfessionType;
  tutorCategory?: string;
  employerCategory?: string;
  clientCategory?: string;
  studentLevel?: string;
  uplineUIN?: string;
  setup2FA?: boolean;
  affiliateLink?: string;
  partialRegistration?: boolean;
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
      // Step 1: Check for duplicate email/phone credentials
      const duplicateCheck = await this.checkDuplicateCredentials(data.email, data.phoneNumber);
      
      if (duplicateCheck.isDuplicate) {
        return { 
          error: { 
            message: duplicateCheck.message || 'Email or phone number already exists in the system' 
          } as AuthError 
        };
      }

      // Step 2: Validate MLM requirements
      const validationResult = await this.validateMLMRequirements(data);
      if (!validationResult.valid) {
        return { error: { message: validationResult.error } as AuthError };
      }

      // Step 3: Check registration permissions for this user type
      const canRegister = await userTypeValidationService.canRegisterForNewUserType(
        data.email,
        data.phoneNumber,
        data.userType
      );

      if (!canRegister.canRegister) {
        return { error: { message: canRegister.message || 'Registration not allowed for this user type' } as AuthError };
      }

      const isProfessional = data.userType === 'professional';
      let mlmResult: any = null;
      let purseId: string | undefined;

      // Step 3: Check if user already exists with different user type
      const existingUser = await this.checkExistingUser(data.email, data.userType);
      if (existingUser.exists && !existingUser.canAddType) {
        return { error: { message: existingUser.message } as AuthError };
      }

      // Step 4: For professionals, create MLM registration immediately
      if (isProfessional) {
        const mlmRequest: MLMUserRegistrationRequest = {
          email: data.email,
          phoneNumber: data.phoneNumber,
          firstName: data.firstName,
          lastName: data.lastName,
          uplineUIN: data.uplineUIN!
        };

        // Initialize MLM user (creates UIN and validates upline)
        mlmResult = await mlmService.registerMLMUser(mlmRequest);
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

      // Step 5: Create or update Supabase auth user
      let authData: any;
      let authError: any;

      if (existingUser.exists) {
        // Handle existing user adding new user type
        const { data: { user } } = await supabase.auth.getUser();
        authData = { user };
        authError = null;

        // Handle user type transitions
        await this.handleUserTypeTransition(user?.id!, existingUser.currentType!, data.userType);
      } else {
        // Create new Supabase auth user
        const signUpResult = await supabase.auth.signUp({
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
        authData = signUpResult.data;
        authError = signUpResult.error;
      }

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
   * Enhanced sign up with UINS integration and MLM tree placement
   */
  async signUpWithUINS(data: EnhancedMLMSignUpData): Promise<AuthResponse> {
    try {
      // Step 1: Validate affiliate link if provided
      if (data.affiliateLink) {
        const affiliateResult = await mlmService.validateAffiliateLink(data.affiliateLink);
        if (affiliateResult.valid && affiliateResult.uplineUIN) {
          data.uplineUIN = affiliateResult.uplineUIN;
        }
      }

      // Step 2: Register user with enhanced MLM system
      const mlmResult = await mlmService.registerMLMUserEnhanced({
        email: data.email,
        phoneNumber: data.phoneNumber,
        firstName: data.firstName,
        lastName: data.lastName,
        userType: data.userType,
        profession: data.profession,
        tutorCategory: data.tutorCategory,
        employerCategory: data.employerCategory,
        clientCategory: data.clientCategory,
        studentLevel: data.studentLevel,
        uplineUIN: data.uplineUIN,
        partialRegistration: data.partialRegistration,
        preferredCurrency: 'USD'
      });

      if (!mlmResult.success) {
        return { error: { message: mlmResult.error || 'Enhanced MLM registration failed' } as AuthError };
      }

      // Step 3: Create Supabase auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            first_name: data.firstName,
            last_name: data.lastName,
            phone: data.phoneNumber,
            user_type: data.userType,
            uins: mlmResult.uins,
            profession: data.profession,
            partial_registration: data.partialRegistration
          }
        }
      });

      if (authError) {
        // Rollback MLM registration if auth fails
        console.error('Auth registration failed, should rollback MLM registration');
        return { error: authError };
      }

      // Step 4: Get purse ID if full registration
      let purseId: string | undefined;
      if (!data.partialRegistration && data.phoneNumber) {
        try {
          const purseBalances = await mlmService.getPurseBalances(mlmResult.uins!);
          if (purseBalances.length > 0) {
            purseId = mlmResult.uins; // UINS serves as purse identifier
          }
        } catch (error) {
          console.warn('Failed to get purse ID:', error);
        }
      }

      return {
        user: authData.user,
        uin: mlmResult.uins,
        purseId: purseId,
        data: {
          mlmRegistered: !data.partialRegistration,
          requiresVerification: !authData.user?.email_confirmed_at
        }
      };
    } catch (error) {
      console.error('Enhanced MLM Sign Up Error:', error);
      return {
        error: {
          message: error instanceof Error ? error.message : 'Enhanced registration failed'
        } as AuthError
      };
    }
  }

  /**
   * Check if email or phone already exists in the system
   * Prevents duplicate registration with same credentials
   */
  private async checkDuplicateCredentials(email: string, phoneNumber: string): Promise<{
    isDuplicate: boolean;
    message?: string;
    existingEmail?: boolean;
    existingPhone?: boolean;
  }> {
    try {
      // Check for existing email in auth.users
      const { data: authUsers } = await supabase.auth.admin.listUsers();
      const emailExists = authUsers.users.some(user => user.email === email);
      
      // Check for existing phone in user_profiles
      const { data: phoneProfiles } = await supabase
        .from('user_profiles')
        .select('email, phone_number')
        .eq('phone_number', phoneNumber);
      
      const phoneExists = phoneProfiles && phoneProfiles.length > 0;
      
      if (emailExists && phoneExists) {
        return {
          isDuplicate: true,
          message: 'Both email and phone number are already registered in the system',
          existingEmail: true,
          existingPhone: true
        };
      }
      
      if (emailExists) {
        return {
          isDuplicate: true,
          message: 'Email address is already registered in the system',
          existingEmail: true,
          existingPhone: false
        };
      }
      
      if (phoneExists) {
        return {
          isDuplicate: true,
          message: 'Phone number is already registered in the system',
          existingEmail: false,
          existingPhone: true
        };
      }
      
      return { isDuplicate: false };
    } catch (error) {
      console.error('Error checking duplicate credentials:', error);
      return { isDuplicate: false };
    }
  }

  /**
   * Check if user exists and can add new user type
   */
  private async checkExistingUser(email: string, newUserType: string): Promise<{
    exists: boolean;
    canAddType: boolean;
    message?: string;
    currentType?: string;
  }> {
    try {
      const { data: profiles } = await supabase
        .from('user_profiles')
        .select('user_type, uin')
        .eq('email', email);

      if (!profiles || profiles.length === 0) {
        return { exists: false, canAddType: false };
      }

      // Check if same user type already exists
      const existingType = profiles.find(p => p.user_type === newUserType);
      if (existingType) {
        return {
          exists: true,
          canAddType: false,
          message: `User already registered as ${newUserType} with this email`,
          currentType: existingType.user_type
        };
      }

      const currentType = profiles[0].user_type;
      
      // Enforce strict user type transition rules
      const restrictedTransitions = {
        professional: ['student', 'client'],
        employer: ['student', 'client'],
        student: ['employer', 'client'],
        client: ['professional', 'student', 'employer']
      };

      if (restrictedTransitions[currentType as keyof typeof restrictedTransitions]?.includes(newUserType)) {
        let message = '';
        if (currentType === 'professional' && newUserType === 'student') {
          message = 'Once you have become a professional, you cannot go back to being an undergraduate on our platform. You are a professional for life.';
        } else if (currentType === 'professional' && newUserType === 'client') {
          message = 'Leave any client feedback through your professional dashboard/profile.';
        } else if (currentType === 'employer' && newUserType === 'client') {
          message = 'An employer already has a business account and therefore, cannot register as a Client user type. Any client feedback can be given through your Employer dashboard/profile.';
        } else if (currentType === 'student' && (newUserType === 'employer' || newUserType === 'client')) {
          message = `Students cannot register as ${newUserType}.`;
        }
        
        return {
          exists: true,
          canAddType: false,
          message,
          currentType
        };
      }

      return {
        exists: true,
        canAddType: true,
        currentType: profiles[0].user_type
      };
    } catch (error) {
      return { exists: false, canAddType: false };
    }
  }

  /**
   * Handle user type transitions based on registration permissions
   */
  private async handleUserTypeTransition(
    userId: string,
    currentUserType: string,
    newUserType: string
  ): Promise<void> {
    try {
      // If student becomes professional, suspend student account
      if (currentUserType === 'student' && newUserType === 'professional') {
        await userTypeValidationService.suspendUserType(userId, 'student');
      }
      
      // Add other transition rules as needed
    } catch (error) {
      console.error('User type transition error:', error);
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
        .from('user_profiles')
        .select('uin, mlm_registered')
        .eq('user_id', userId)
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