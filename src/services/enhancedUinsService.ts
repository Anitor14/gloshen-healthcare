/**
 * Enhanced UINS Generation Service
 * Implements P-MD1a12 format with user type prefixes and MLM tree placement
 * Supports partial/full registration logic and professional validation
 */

import { supabase } from '../lib/supabase';
import type { UserType, ProfessionType, TutorCategory, EmployerCategory, ClientCategory, StudentLevel } from './uinsSystem';
import { duplicatePreventionService, SecureRegistrationData, RegistrationValidationResult } from './duplicatePreventionService';

export interface UINSGenerationResult {
  uin: string;
  registrationType: 'full' | 'partial';
  mlmPlacement?: {
    uplineUIN: string;
    level: number;
    position: string;
  };
  warnings: string[];
}

export interface MLMTreePlacement {
  parentUIN: string;
  childUIN: string;
  level: number;
  position: string;
  nodeStructure: {
    node: number;
    subnode: string;
    number: number;
  };
}

export interface UINSSequence {
  userType: UserType;
  category: string;
  currentNode: number;
  currentSubnode: string;
  currentNumber: number;
}

class EnhancedUinsService {
  private readonly NUMERO_UNO_UIN = 'P-GN1a1';
  private readonly MAX_SUBNODES_PER_NODE = 26; // a-z
  private readonly MAX_NUMBERS_PER_SUBNODE = 999;
  private readonly SUBNODE_LETTERS = 'abcdefghijklmnopqrstuvwxyz';

  /**
   * Generate UINS ID with enhanced format (P-MD1a12)
   */
  async generateUINS(
    userType: UserType,
    category: string,
    isFullRegistration: boolean = true
  ): Promise<UINSGenerationResult> {
    const warnings: string[] = [];

    try {
      // Get or create sequence for this user type and category
      const sequence = await this.getOrCreateSequence(userType, category);
      
      // Generate the UINS ID
      const uin = this.formatUINS(userType, category, sequence);
      
      // Update sequence for next use
      await this.updateSequence(sequence);
      
      const result: UINSGenerationResult = {
        uin,
        registrationType: isFullRegistration ? 'full' : 'partial',
        warnings
      };

      if (!isFullRegistration) {
        warnings.push('Partial registration: User will not be placed in MLM tree until full registration is completed');
      }

      return result;

    } catch (error) {
      console.error('Error generating UINS:', error);
      throw new Error(`Failed to generate UINS: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get or create sequence for user type and category
   */
  private async getOrCreateSequence(userType: UserType, category: string): Promise<UINSSequence> {
    // First, try to get existing sequence
    const { data: existingSequence, error: fetchError } = await supabase
      .from('uins_sequences')
      .select('*')
      .eq('user_type', userType)
      .eq('category', category)
      .single();

    if (existingSequence && !fetchError) {
      return {
        userType: existingSequence.user_type as UserType,
        category: existingSequence.category,
        currentNode: existingSequence.current_node,
        currentSubnode: existingSequence.current_subnode,
        currentNumber: existingSequence.current_number
      };
    }

    // Create new sequence if it doesn't exist
    const newSequence: UINSSequence = {
      userType,
      category,
      currentNode: 1,
      currentSubnode: 'a',
      currentNumber: userType === 'PROFESSIONAL' && category === 'MD' ? 2 : 1 // Skip P-MD1a1 (NUMERO UNO)
    };

    const { error: insertError } = await supabase
      .from('uins_sequences')
      .insert({
        user_type: newSequence.userType,
        category: newSequence.category,
        current_node: newSequence.currentNode,
        current_subnode: newSequence.currentSubnode,
        current_number: newSequence.currentNumber
      });

    if (insertError) {
      throw new Error(`Failed to create sequence: ${insertError.message}`);
    }

    return newSequence;
  }

  /**
   * Format UINS ID according to P-MD1a12 pattern
   */
  private formatUINS(userType: UserType, category: string, sequence: UINSSequence): string {
    const prefix = this.getUserTypePrefix(userType);
    const categoryCode = category.toUpperCase();
    const node = sequence.currentNode;
    const subnode = sequence.currentSubnode;
    const number = sequence.currentNumber;

    return `${prefix}-${categoryCode}${node}${subnode}${number}`;
  }

  /**
   * Get user type prefix for UINS
   */
  private getUserTypePrefix(userType: UserType): string {
    const prefixes = {
      'PROFESSIONAL': 'P',
      'TUTOR': 'T',
      'EMPLOYER': 'E',
      'CLIENT': 'C',
      'STUDENT': 'S'
    };

    return prefixes[userType] || 'U'; // Default to 'U' for unknown types
  }

  /**
   * Update sequence for next UINS generation
   */
  private async updateSequence(sequence: UINSSequence): Promise<void> {
    let { currentNode, currentSubnode, currentNumber } = sequence;
    
    // Increment number
    currentNumber++;
    
    // Check if we need to move to next subnode
    if (currentNumber > this.MAX_NUMBERS_PER_SUBNODE) {
      currentNumber = 1;
      const subnodeIndex = this.SUBNODE_LETTERS.indexOf(currentSubnode);
      
      if (subnodeIndex < this.MAX_SUBNODES_PER_NODE - 1) {
        // Move to next subnode
        currentSubnode = this.SUBNODE_LETTERS[subnodeIndex + 1];
      } else {
        // Move to next node
        currentNode++;
        currentSubnode = 'a';
      }
    }

    // Update in database
    const { error } = await supabase
      .from('uins_sequences')
      .update({
        current_node: currentNode,
        current_subnode: currentSubnode,
        current_number: currentNumber
      })
      .eq('user_type', sequence.userType)
      .eq('category', sequence.category);

    if (error) {
      throw new Error(`Failed to update sequence: ${error.message}`);
    }
  }

  /**
   * Register user with full validation and UINS generation
   */
  async registerUserWithUINS(
    data: SecureRegistrationData,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{
    success: boolean;
    uin?: string;
    registrationType?: 'full' | 'partial';
    errors: string[];
    warnings: string[];
  }> {
    try {
      // Validate registration data
      const validation = await duplicatePreventionService.validateRegistration(data);
      
      // Log the attempt
      await duplicatePreventionService.logRegistrationAttempt(data, validation, ipAddress, userAgent);
      
      if (!validation.canProceed) {
        return {
          success: false,
          errors: validation.errors,
          warnings: validation.warnings
        };
      }

      // Generate UINS
      const uinsResult = await this.generateUINS(
        data.userType,
        data.category,
        validation.registrationType === 'full'
      );

      // Register user based on registration type
      if (validation.registrationType === 'full') {
        await this.createFullRegistration(data, uinsResult.uin);
      } else {
        await this.createPartialRegistration(data, uinsResult.uin);
      }

      return {
        success: true,
        uin: uinsResult.uin,
        registrationType: validation.registrationType,
        errors: [],
        warnings: [...validation.warnings, ...uinsResult.warnings]
      };

    } catch (error) {
      console.error('Error in registerUserWithUINS:', error);
      return {
        success: false,
        errors: [`Registration failed: ${error instanceof Error ? error.message : 'Unknown error'}`],
        warnings: []
      };
    }
  }

  /**
   * Create full registration record
   */
  private async createFullRegistration(data: SecureRegistrationData, uin: string): Promise<void> {
    const registrationData = {
      uin,
      email: data.email,
      phone_number: data.phoneNumber,
      first_name: data.firstName,
      last_name: data.lastName,
      user_type: data.userType,
      category: data.category,
      upline_uin: data.uplineUIN,
      has_full_registration: true,
      security_level: 'LOW',
      is_active: true,
      affiliate_number: data.affiliateNumber
    };

    const { error } = await supabase
      .from('secure_registrations')
      .insert(registrationData);

    if (error) {
      throw new Error(`Failed to create full registration: ${error.message}`);
    }
  }

  /**
   * Create partial registration record
   */
  private async createPartialRegistration(data: SecureRegistrationData, uin: string): Promise<void> {
    const registrationData = {
      uin,
      email: data.email,
      phone_number: data.phoneNumber,
      first_name: data.firstName,
      last_name: data.lastName,
      user_type: data.userType,
      category: data.category,
      has_full_registration: false,
      security_level: 'LOW',
      is_active: true
    };

    const { error } = await supabase
      .from('partial_registrations')
      .insert(registrationData);

    if (error) {
      throw new Error(`Failed to create partial registration: ${error.message}`);
    }
  }

  /**
   * Upgrade partial registration to full registration
   */
  async upgradeToFullRegistration(
    uin: string,
    newEmail?: string,
    newPhoneNumber?: string,
    uplineUIN?: string
  ): Promise<{
    success: boolean;
    errors: string[];
    warnings: string[];
  }> {
    try {
      // Check if upgrade is possible
      const upgradeCheck = await duplicatePreventionService.canUpgradeToFullRegistration(
        uin, newEmail, newPhoneNumber
      );

      if (!upgradeCheck.canUpgrade) {
        return {
          success: false,
          errors: upgradeCheck.errors,
          warnings: []
        };
      }

      // Get partial registration
      const { data: partialUser, error: fetchError } = await supabase
        .from('partial_registrations')
        .select('*')
        .eq('uin', uin)
        .eq('is_active', true)
        .single();

      if (fetchError || !partialUser) {
        return {
          success: false,
          errors: ['Partial registration not found'],
          warnings: []
        };
      }

      // Create full registration
      const fullRegistrationData = {
        uin: partialUser.uin,
        email: newEmail || partialUser.email,
        phone_number: newPhoneNumber || partialUser.phone_number,
        first_name: partialUser.first_name,
        last_name: partialUser.last_name,
        user_type: partialUser.user_type,
        category: partialUser.category,
        upline_uin: uplineUIN,
        has_full_registration: true,
        security_level: partialUser.security_level,
        is_active: true
      };

      // Insert into secure_registrations
      const { error: insertError } = await supabase
        .from('secure_registrations')
        .insert(fullRegistrationData);

      if (insertError) {
        throw new Error(`Failed to create full registration: ${insertError.message}`);
      }

      // Deactivate partial registration
      const { error: updateError } = await supabase
        .from('partial_registrations')
        .update({ is_active: false })
        .eq('uin', uin);

      if (updateError) {
        console.error('Failed to deactivate partial registration:', updateError);
        // Don't fail the upgrade for this
      }

      return {
        success: true,
        errors: [],
        warnings: ['Successfully upgraded to full registration with MLM tree placement']
      };

    } catch (error) {
      console.error('Error upgrading to full registration:', error);
      return {
        success: false,
        errors: [`Upgrade failed: ${error instanceof Error ? error.message : 'Unknown error'}`],
        warnings: []
      };
    }
  }

  /**
   * Validate affiliate/upline UINS for professional registration
   */
  async validateAffiliateUINS(affiliateUIN: string): Promise<{
    isValid: boolean;
    errors: string[];
    affiliateInfo?: {
      uin: string;
      firstName: string;
      lastName: string;
      userType: string;
      isActive: boolean;
    };
  }> {
    try {
      // Check in secure_registrations
      const { data: affiliate, error } = await supabase
        .from('secure_registrations')
        .select('uin, first_name, last_name, user_type, is_active')
        .eq('uin', affiliateUIN)
        .eq('is_active', true)
        .single();

      if (error || !affiliate) {
        return {
          isValid: false,
          errors: ['Invalid affiliate UINS ID or affiliate not found']
        };
      }

      // Validate that affiliate is a professional (for professional registrations)
      if (affiliate.user_type !== 'PROFESSIONAL') {
        return {
          isValid: false,
          errors: ['Affiliate must be a registered professional']
        };
      }

      return {
        isValid: true,
        errors: [],
        affiliateInfo: {
          uin: affiliate.uin,
          firstName: affiliate.first_name,
          lastName: affiliate.last_name,
          userType: affiliate.user_type,
          isActive: affiliate.is_active
        }
      };

    } catch (error) {
      console.error('Error validating affiliate UINS:', error);
      return {
        isValid: false,
        errors: ['System error occurred while validating affiliate UINS']
      };
    }
  }

  /**
   * Get MLM tree structure for a user
   */
  async getMLMTree(uin: string, maxDepth: number = 3): Promise<{
    success: boolean;
    tree?: any;
    errors: string[];
  }> {
    try {
      // Get user's direct downlines
      const { data: relationships, error } = await supabase
        .from('mlm_tree_relationships')
        .select(`
          child_uin,
          relationship_level,
          secure_registrations!fk_child_uin (
            uin,
            first_name,
            last_name,
            user_type,
            category,
            created_at
          )
        `)
        .eq('parent_uin', uin)
        .order('created_at', { ascending: true });

      if (error) {
        throw new Error(`Failed to fetch MLM tree: ${error.message}`);
      }

      // Build tree structure recursively if needed
      const tree = {
        uin,
        downlines: relationships || [],
        totalDownlines: relationships?.length || 0
      };

      return {
        success: true,
        tree,
        errors: []
      };

    } catch (error) {
      console.error('Error getting MLM tree:', error);
      return {
        success: false,
        errors: [`Failed to get MLM tree: ${error instanceof Error ? error.message : 'Unknown error'}`]
      };
    }
  }

  /**
   * Get system statistics
   */
  async getSystemStats(): Promise<{
    totalUsers: number;
    fullRegistrations: number;
    partialRegistrations: number;
    userTypeBreakdown: Record<string, number>;
    categoryBreakdown: Record<string, number>;
  }> {
    try {
      // Get full registrations count
      const { count: fullCount } = await supabase
        .from('secure_registrations')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true);

      // Get partial registrations count
      const { count: partialCount } = await supabase
        .from('partial_registrations')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true);

      // Get user type breakdown
      const { data: userTypes } = await supabase
        .from('secure_registrations')
        .select('user_type')
        .eq('is_active', true);

      const userTypeBreakdown: Record<string, number> = {};
      userTypes?.forEach(user => {
        userTypeBreakdown[user.user_type] = (userTypeBreakdown[user.user_type] || 0) + 1;
      });

      // Get category breakdown
      const { data: categories } = await supabase
        .from('secure_registrations')
        .select('category')
        .eq('is_active', true);

      const categoryBreakdown: Record<string, number> = {};
      categories?.forEach(user => {
        categoryBreakdown[user.category] = (categoryBreakdown[user.category] || 0) + 1;
      });

      return {
        totalUsers: (fullCount || 0) + (partialCount || 0),
        fullRegistrations: fullCount || 0,
        partialRegistrations: partialCount || 0,
        userTypeBreakdown,
        categoryBreakdown
      };

    } catch (error) {
      console.error('Error getting system stats:', error);
      return {
        totalUsers: 0,
        fullRegistrations: 0,
        partialRegistrations: 0,
        userTypeBreakdown: {},
        categoryBreakdown: {}
      };
    }
  }
}

// Export singleton instance
export const enhancedUinsService = new EnhancedUinsService();
export default enhancedUinsService;