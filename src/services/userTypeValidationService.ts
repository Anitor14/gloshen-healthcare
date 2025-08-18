import { supabase } from '../config/supabase';
import type { UserRole } from '@/lib/unis';

export interface UserTypeValidationResult {
  isValid: boolean;
  registeredUserTypes: UserRole[];
  canRegisterAs?: UserRole[];
  message?: string;
  shouldSuspendAccount?: boolean;
  activeUserType?: UserRole;
}

export interface RegistrationPermission {
  userType: UserRole;
  canRegisterAs: UserRole[];
  restrictions?: string[];
}

// Registration permissions table based on user requirements
const REGISTRATION_PERMISSIONS: Record<UserRole, RegistrationPermission> = {
  professional: {
    userType: 'professional',
    canRegisterAs: ['tutor', 'employer'],
    restrictions: [
      'Cannot register as student - once professional, always professional',
      'Cannot register as client - use professional dashboard for feedback'
    ]
  },
  tutor: {
    userType: 'tutor',
    canRegisterAs: ['professional', 'student', 'employer', 'client']
  },
  student: {
    userType: 'student',
    canRegisterAs: ['professional', 'tutor'],
    restrictions: [
      'Professional registration suspends student account',
      'Cannot register as employer',
      'Cannot register as client'
    ]
  },
  employer: {
    userType: 'employer',
    canRegisterAs: ['professional', 'tutor'],
    restrictions: [
      'Cannot register as student',
      'Cannot register as client - use employer dashboard for feedback'
    ]
  },
  client: {
    userType: 'client',
    canRegisterAs: ['tutor'],
    restrictions: [
      'Cannot register as professional',
      'Can only register as tutor if not also registered as professional',
      'Cannot register as student',
      'Cannot register as employer'
    ]
  }
};

export class UserTypeValidationService {
  /**
   * Validates if a user can log in with the selected user type
   */
  async validateUserTypeLogin(
    email: string, 
    selectedUserType: UserRole
  ): Promise<UserTypeValidationResult> {
    try {
      // Get all user profiles for this email
      const { data: profiles, error } = await supabase
        .from('user_profiles')
        .select('user_type, uin, is_active, is_suspended')
        .eq('email', email);

      if (error) {
        console.error('Database error:', error);
        return {
          isValid: false,
          registeredUserTypes: [],
          message: 'Database error. Please try again.'
        };
      }

      if (!profiles || profiles.length === 0) {
        return {
          isValid: false,
          registeredUserTypes: [],
          message: `No account found with email ${email}. Please sign up first.`
        };
      }

      const registeredUserTypes = profiles
        .filter(p => p.is_active && !p.is_suspended)
        .map(p => p.user_type as UserRole);

      const allRegisteredTypes = profiles.map(p => p.user_type as UserRole);

      // Check if user is registered for the selected user type
      const selectedProfile = profiles.find(p => p.user_type === selectedUserType);
      
      if (!selectedProfile) {
        const availableTypes = this.getAvailableRegistrationTypes(allRegisteredTypes);
        
        return {
          isValid: false,
          registeredUserTypes: allRegisteredTypes,
          message: `You are not registered as a ${selectedUserType}. You are registered as: ${registeredUserTypes.join(', ')}. Please select the correct user type or register for a new account type.`,
          canRegisterAs: availableTypes,
          activeUserType: registeredUserTypes[0] // Suggest first active type
        };
      }

      // Check if the specific user type is active and not suspended
      if (!selectedProfile.is_active || selectedProfile.is_suspended) {
        return {
          isValid: false,
          registeredUserTypes: allRegisteredTypes,
          message: `Your ${selectedUserType} account has been suspended. Please contact support or try a different user type.`,
          canRegisterAs: registeredUserTypes.filter(t => t !== selectedUserType)
        };
      }

      return {
        isValid: true,
        registeredUserTypes: allRegisteredTypes,
        activeUserType: selectedUserType,
        message: 'Login successful'
      };

    } catch (error) {
      console.error('User type validation error:', error);
      return {
        isValid: false,
        registeredUserTypes: [],
        message: 'An error occurred during validation. Please try again.'
      };
    }
  }

  /**
   * Get available registration types based on current user types
   */
  private getAvailableRegistrationTypes(currentUserTypes: UserRole[]): UserRole[] {
    const availableTypes = new Set<UserRole>();
    
    currentUserTypes.forEach(userType => {
      const permissions = REGISTRATION_PERMISSIONS[userType];
      if (permissions) {
        permissions.canRegisterAs.forEach(type => {
          // Apply restrictions logic
          if (this.canRegisterForType(currentUserTypes, type)) {
            availableTypes.add(type);
          }
        });
      }
    });

    return Array.from(availableTypes);
  }

  /**
   * Check if user can register for a specific type based on restrictions
   */
  private canRegisterForType(currentUserTypes: UserRole[], targetType: UserRole): boolean {
    // Apply specific restriction rules from the table
    
    // Professional restrictions
    if (targetType === 'professional') {
      // Students cannot register as professional
      if (currentUserTypes.includes('student')) {
        return false;
      }
      // Clients cannot register as professional
      if (currentUserTypes.includes('client')) {
        return false;
      }
    }
    
    // Tutor restrictions
    if (targetType === 'tutor') {
      // Professional can register as tutor only if not already student
      if (currentUserTypes.includes('professional') && currentUserTypes.includes('student')) {
        return false;
      }
      // Student can register as tutor only if not already professional
      if (currentUserTypes.includes('student') && currentUserTypes.includes('professional')) {
        return false;
      }
      // Client can register as tutor only if not also professional
      if (currentUserTypes.includes('client') && currentUserTypes.includes('professional')) {
        return false;
      }
    }
    
    // Student restrictions
    if (targetType === 'student') {
      // Professional cannot register as student (account gets suspended)
      if (currentUserTypes.includes('professional')) {
        return false;
      }
      // Employer cannot register as student
      if (currentUserTypes.includes('employer')) {
        return false;
      }
      // Client cannot register as student
      if (currentUserTypes.includes('client')) {
        return false;
      }
    }
    
    // Employer restrictions
    if (targetType === 'employer') {
      // Student cannot register as employer
      if (currentUserTypes.includes('student')) {
        return false;
      }
      // Client cannot register as employer
      if (currentUserTypes.includes('client')) {
        return false;
      }
    }
    
    // Client restrictions
    if (targetType === 'client') {
      // No additional restrictions for client registration
      return true;
    }
    
    return true;
  }

  /**
   * Suspend a specific user type account using database function
   */
  private async suspendUserType(email: string, userTypeToSuspend: UserRole): Promise<void> {
    try {
      const { error } = await supabase
        .rpc('suspend_user_type_by_email', {
          p_email: email,
          p_user_type: userTypeToSuspend,
          p_reason: 'Account transition'
        });
        
      if (error) {
        console.error('Error suspending user type:', error);
      }
    } catch (error) {
      console.error('Suspend user type error:', error);
    }
  }

  /**
   * Check if user can register a new user type with same email/phone
   */
  async canRegisterNewUserType(
    email: string, 
    phoneNumber: string, 
    newUserType: UserRole
  ): Promise<{ canRegister: boolean; message: string; existingUIN?: string }> {
    try {
      // Use the database function to check registration permissions
      const { data, error } = await supabase
        .rpc('check_registration_permission', {
          p_email: email,
          p_new_user_type: newUserType
        });

      if (error) {
        console.error('Database function error:', error);
        return {
          canRegister: false,
          message: 'Error checking registration eligibility'
        };
      }

      if (!data || data.length === 0) {
        return {
          canRegister: true,
          message: 'New registration allowed'
        };
      }

      const result = data[0];
      
      // Get existing UIN if available
      const { data: profiles } = await supabase
        .from('user_profiles')
        .select('uin')
        .eq('email', email)
        .limit(1);
      
      const existingUIN = profiles?.[0]?.uin;

      return {
        canRegister: result.allowed,
        message: result.reason || (result.allowed ? `You can register as a ${newUserType}` : `Cannot register as ${newUserType}`),
        existingUIN
      };

    } catch (error) {
      console.error('Registration validation error:', error);
      return {
        canRegister: false,
        message: 'Error validating registration eligibility'
      };
    }
  }

  /**
   * Get specific restriction message for registration attempt
   */
  private getRegistrationRestrictions(existingTypes: UserRole[], targetType: UserRole): string {
    const existing = existingTypes.join(', ');
    
    switch (targetType) {
      case 'professional':
        if (existingTypes.includes('student')) {
          return `Students cannot register as professionals. Current registration: ${existing}`;
        }
        if (existingTypes.includes('client')) {
          return `Clients cannot register as professionals. Current registration: ${existing}`;
        }
        break;
        
      case 'student':
        if (existingTypes.includes('professional')) {
          return `Professionals cannot register as students (account would be suspended). Current registration: ${existing}`;
        }
        if (existingTypes.includes('employer')) {
          return `Employers cannot register as students. Current registration: ${existing}`;
        }
        if (existingTypes.includes('client')) {
          return `Clients cannot register as students. Current registration: ${existing}`;
        }
        break;
        
      case 'employer':
        if (existingTypes.includes('student')) {
          return `Students cannot register as employers. Current registration: ${existing}`;
        }
        if (existingTypes.includes('client')) {
          return `Clients cannot register as employers. Current registration: ${existing}`;
        }
        break;
        
      case 'tutor':
        if (existingTypes.includes('professional') && existingTypes.includes('student')) {
          return `Cannot register as tutor when registered as both professional and student. Current registration: ${existing}`;
        }
        if (existingTypes.includes('client') && existingTypes.includes('professional')) {
          return `Cannot register as tutor when registered as both client and professional. Current registration: ${existing}`;
        }
        break;
    }
    
    return `Registration not allowed based on current user types: ${existing}`;
  }

  /**
   * Get registration permissions table for documentation
   */
  getRegistrationPermissionsTable(): Record<UserRole, RegistrationPermission> {
    return REGISTRATION_PERMISSIONS;
  }
}

export const userTypeValidationService = new UserTypeValidationService();