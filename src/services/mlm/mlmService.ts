/**
 * MLM Service Layer
 * 
 * Provides a comprehensive service layer for MLM operations including:
 * - User registration with MLM integration
 * - Commission calculations and distributions
 * - MLM tree management and statistics
 * - Purse and transaction management
 * 
 * This service integrates with the UIN system, QUID system, and MLM AI Agent
 * to provide a complete MLM solution.
 */

import { createClient } from '@supabase/supabase-js';
import { MLMPurseTransactionAgent } from './mlmAgent';
import { UINSystem } from './uinSystem';
import { QUIDSystem } from './quidSystem';
import { UINSSystem, UINSUser, UserType, ProfessionType } from '../uinsSystem';

// Types and Interfaces
export interface MLMUser {
  id: string;
  uin: string;
  email: string;
  phoneNumber: string;
  fullName: string;
  uplineUIN?: string;
  mlmLevel: number;
  totalEarnings: number;
  directReferrals: number;
  isActive: boolean;
  isNumeroUno: boolean;
  createdAt: string;
}

export interface MLMTreeNode {
  uin: string;
  fullName: string;
  email: string;
  level: number;
  directReferrals: number;
  totalEarnings: number;
  children: MLMTreeNode[];
  isActive: boolean;
}

export interface MLMStats {
  totalUsers: number;
  activeUsers: number;
  totalTransactions: number;
  totalCommissions: number;
  averageEarningsPerUser: number;
  topPerformers: MLMUser[];
}

export interface PurseBalance {
  currency: string;
  balance: number;
  lastUpdated: string;
}

export interface MLMTransaction {
  id: string;
  transactionId: string;
  fromUserId?: string;
  toUserId: string;
  amount: number;
  currency: string;
  transactionType: string;
  status: string;
  description: string;
  metadata?: any;
  createdAt: string;
}

export interface MLMRegistrationRequest {
  email: string;
  phoneNumber: string;
  fullName: string;
  uplineUIN?: string;
  password: string;
  preferredCurrency?: string;
}

export interface MLMCommissionPreview {
  transactionAmount: number;
  totalCommission: number;
  commissionPercentage: string;
  uplineCommissions: Array<{
    uin: string;
    level: number;
    commission: number;
  }>;
  numeroUnoBonus: number;
  recipientGets: number;
}

class MLMService {
  private supabase;
  private mlmAgent: MLMPurseTransactionAgent;
  private uinSystem: UINSystem;
  private quidSystem: QUIDSystem;
  private uinsSystem: UINSSystem;

  constructor() {
    this.supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    
    this.mlmAgent = new MLMPurseTransactionAgent();
    this.uinSystem = new UINSystem();
    this.quidSystem = new QUIDSystem();
    this.uinsSystem = new UINSSystem();
  }

  /**
   * Register a new user in the MLM system (Legacy method)
   */
  async registerMLMUser(request: MLMRegistrationRequest): Promise<{
    success: boolean;
    user?: MLMUser;
    uin?: string;
    error?: string;
  }> {
    try {
      // Initialize the MLM agent
      await this.mlmAgent.initialize();
      
      // Register user through MLM agent
      const result = await this.mlmAgent.initializeNewUser(request);
      
      if (!result.success) {
        return {
          success: false,
          error: result.error
        };
      }

      // Get the created user details
      const user = await this.getUserByUIN(result.uin!);
      
      return {
        success: true,
        user: user!,
        uin: result.uin
      };
    } catch (error) {
      console.error('MLM Registration Error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Registration failed'
      };
    }
  }

  /**
   * Enhanced MLM registration with UINS integration
   */
  async registerMLMUserEnhanced(userData: {
    email: string;
    phoneNumber?: string;
    firstName: string;
    lastName: string;
    userType: UserType;
    profession?: ProfessionType;
    tutorCategory?: string;
    employerCategory?: string;
    clientCategory?: string;
    studentLevel?: string;
    uplineUIN?: string;
    partialRegistration?: boolean;
    preferredCurrency?: string;
  }): Promise<{
    success: boolean;
    user?: UINSUser;
    uins?: string;
    error?: string;
    isPartial?: boolean;
  }> {
    try {
      // Register user with UINS system
      const uinsResult = await this.uinsSystem.registerUser(userData);
      
      if (!uinsResult.success) {
        return {
          success: false,
          error: uinsResult.error
        };
      }

      // For full registrations (not partial), create QUID purse and MLM tree placement
      if (!userData.partialRegistration && userData.phoneNumber) {
        try {
          // Create QUID purse
          const purse = await this.quidSystem.createPurse(
            uinsResult.uins!,
            userData.preferredCurrency || 'USD'
          );
          
          if (!purse.success) {
            console.warn('Failed to create QUID purse for user:', uinsResult.uins);
          }

          // Place user in MLM tree if upline is provided
          if (userData.uplineUIN) {
            const treeResult = await this.placeUserInMLMTree(
              uinsResult.uins!,
              userData.uplineUIN,
              userData.userType
            );
            
            if (!treeResult.success) {
              console.warn('MLM tree placement failed:', treeResult.error);
            }
          }
        } catch (error) {
          console.error('Error in post-registration setup:', error);
        }
      }

      return {
        success: true,
        user: uinsResult.user,
        uins: uinsResult.uins,
        isPartial: userData.partialRegistration
      };
    } catch (error) {
      console.error('Enhanced MLM Registration Error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Enhanced registration failed'
      };
    }
  }

  /**
   * Get user by UIN
   */
  async getUserByUIN(uin: string): Promise<MLMUser | null> {
    try {
      const { data, error } = await this.supabase
        .from('profiles')
        .select('*')
        .eq('uin', uin)
        .single();

      if (error || !data) {
        return null;
      }

      return {
        id: data.id,
        uin: data.uin,
        email: data.email,
        phoneNumber: data.phone_number,
        fullName: data.full_name,
        uplineUIN: data.upline_uin,
        mlmLevel: data.mlm_level || 1,
        totalEarnings: data.total_earnings || 0,
        directReferrals: data.direct_referrals || 0,
        isActive: data.is_active,
        isNumeroUno: data.is_numero_uno || false,
        createdAt: data.created_at
      };
    } catch (error) {
      console.error('Error fetching user by UIN:', error);
      return null;
    }
  }

  /**
   * Get MLM tree for a user
   */
  async getMLMTree(uin: string, maxDepth: number = 5): Promise<MLMTreeNode | null> {
    try {
      const { data, error } = await this.supabase
        .rpc('get_mlm_tree', {
          root_uin: uin,
          max_depth: maxDepth
        });

      if (error || !data) {
        return null;
      }

      return this.buildTreeFromData(data);
    } catch (error) {
      console.error('Error fetching MLM tree:', error);
      return null;
    }
  }

  /**
   * Get user's purse balances
   */
  async getPurseBalances(userId: string): Promise<PurseBalance[]> {
    try {
      const { data, error } = await this.supabase
        .from('purses')
        .select('*')
        .eq('user_id', userId);

      if (error) {
        throw error;
      }

      return data.map(purse => ({
        currency: purse.currency,
        balance: purse.balance,
        lastUpdated: purse.last_updated
      }));
    } catch (error) {
      console.error('Error fetching purse balances:', error);
      return [];
    }
  }

  /**
   * Get transaction history for a user
   */
  async getTransactionHistory(
    userId: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<MLMTransaction[]> {
    try {
      const { data, error } = await this.supabase
        .from('quid_transactions')
        .select('*')
        .or(`from_user_id.eq.${userId},to_user_id.eq.${userId}`)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        throw error;
      }

      return data.map(tx => ({
        id: tx.id,
        transactionId: tx.transaction_id,
        fromUserId: tx.from_user_id,
        toUserId: tx.to_user_id,
        amount: tx.amount,
        currency: tx.currency,
        transactionType: tx.transaction_type,
        status: tx.status,
        description: tx.description,
        metadata: tx.metadata,
        createdAt: tx.created_at
      }));
    } catch (error) {
      console.error('Error fetching transaction history:', error);
      return [];
    }
  }

  /**
   * Get MLM statistics
   */
  async getMLMStats(): Promise<MLMStats> {
    try {
      const { data, error } = await this.supabase
        .rpc('get_mlm_system_stats');

      if (error) {
        throw error;
      }

      return {
        totalUsers: data.total_users || 0,
        activeUsers: data.active_users || 0,
        totalTransactions: data.total_transactions || 0,
        totalCommissions: data.total_commissions || 0,
        averageEarningsPerUser: data.average_earnings || 0,
        topPerformers: data.top_performers || []
      };
    } catch (error) {
      console.error('Error fetching MLM stats:', error);
      return {
        totalUsers: 0,
        activeUsers: 0,
        totalTransactions: 0,
        totalCommissions: 0,
        averageEarningsPerUser: 0,
        topPerformers: []
      };
    }
  }

  /**
   * Calculate MLM commission preview
   */
  async calculateCommissionPreview(
    amount: number,
    recipientUIN: string
  ): Promise<MLMCommissionPreview | null> {
    try {
      const { data, error } = await this.supabase
        .rpc('calculate_mlm_commission_preview', {
          transaction_amount: amount,
          recipient_uin: recipientUIN
        });

      if (error || !data) {
        return null;
      }

      return {
        transactionAmount: data.transaction_amount,
        totalCommission: data.total_commission,
        commissionPercentage: data.commission_percentage,
        uplineCommissions: data.upline_commissions || [],
        numeroUnoBonus: data.numero_uno_bonus,
        recipientGets: data.recipient_gets
      };
    } catch (error) {
      console.error('Error calculating commission preview:', error);
      return null;
    }
  }

  /**
   * Process a transaction through the MLM system
   */
  async processTransaction(request: {
    fromUIN: string;
    toUIN: string;
    amount: number;
    currency: string;
    transactionType: string;
    description?: string;
  }): Promise<{
    success: boolean;
    transactionId?: string;
    error?: string;
  }> {
    try {
      await this.mlmAgent.initialize();
      
      const result = await this.mlmAgent.processTransaction({
        fromUIN: request.fromUIN,
        toUIN: request.toUIN,
        amount: request.amount,
        currency: request.currency,
        transactionType: request.transactionType,
        description: request.description
      });

      return {
        success: result.success,
        transactionId: result.transactionId,
        error: result.error
      };
    } catch (error) {
      console.error('Transaction processing error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Transaction failed'
      };
    }
  }

  /**
   * Generate affiliate link for a user
   */
  async generateAffiliateLink(uin: string): Promise<string | null> {
    try {
      await this.mlmAgent.initialize();
      return await this.mlmAgent.generateAffiliateLink(uin);
    } catch (error) {
      console.error('Error generating affiliate link:', error);
      return null;
    }
  }

  /**
   * Validate affiliate link
   */
  async validateAffiliateLink(link: string): Promise<{
    valid: boolean;
    uplineUIN?: string;
    error?: string;
  }> {
    try {
      await this.mlmAgent.initialize();
      const result = await this.mlmAgent.validateAffiliateLink(link);
      
      return {
        valid: result.valid,
        uplineUIN: result.uplineUIN,
        error: result.error
      };
    } catch (error) {
      console.error('Error validating affiliate link:', error);
      return {
        valid: false,
        error: error instanceof Error ? error.message : 'Validation failed'
      };
    }
  }

  /**
   * Get top MLM performers
   */
  async getTopPerformers(limit: number = 10): Promise<MLMUser[]> {
    try {
      const { data, error } = await this.supabase
        .rpc('get_top_mlm_performers', {
          limit_count: limit
        });

      if (error || !data) {
        return [];
      }

      return data.map((performer: any) => ({
        id: performer.id,
        uin: performer.uin,
        email: performer.email,
        phoneNumber: performer.phone_number,
        fullName: performer.full_name,
        uplineUIN: performer.upline_uin,
        mlmLevel: performer.mlm_level,
        totalEarnings: performer.total_earnings,
        directReferrals: performer.direct_referrals,
        isActive: performer.is_active,
        isNumeroUno: performer.is_numero_uno,
        createdAt: performer.created_at
      }));
    } catch (error) {
      console.error('Error fetching top performers:', error);
      return [];
    }
  }

  /**
   * Validate MLM tree integrity
   */
  async validateMLMTree(): Promise<{
    valid: boolean;
    issues: Array<{
      type: string;
      uin: string;
      description: string;
    }>;
  }> {
    try {
      const { data, error } = await this.supabase
        .rpc('validate_mlm_tree');

      if (error) {
        throw error;
      }

      return {
        valid: !data || data.length === 0,
        issues: data || []
      };
    } catch (error) {
      console.error('Error validating MLM tree:', error);
      return {
        valid: false,
        issues: [{
          type: 'VALIDATION_ERROR',
          uin: 'UNKNOWN',
          description: error instanceof Error ? error.message : 'Validation failed'
        }]
      };
    }
  }

  /**
   * Helper method to build tree structure from flat data
   */
  private buildTreeFromData(data: any[]): MLMTreeNode {
    const nodeMap = new Map<string, MLMTreeNode>();
    let root: MLMTreeNode | null = null;

    // Create all nodes
    data.forEach(item => {
      const node: MLMTreeNode = {
        uin: item.uin,
        fullName: item.full_name,
        email: item.email,
        level: item.level,
        directReferrals: item.direct_referrals || 0,
        totalEarnings: item.total_earnings || 0,
        children: [],
        isActive: item.is_active
      };
      
      nodeMap.set(item.uin, node);
      
      if (item.level === 0) {
        root = node;
      }
    });

    // Build parent-child relationships
    data.forEach(item => {
      if (item.upline_uin && nodeMap.has(item.upline_uin)) {
        const parent = nodeMap.get(item.upline_uin)!;
        const child = nodeMap.get(item.uin)!;
        parent.children.push(child);
      }
    });

    return root!;
  }
}

// Export singleton instance
export const mlmService = new MLMService();
export default mlmService;