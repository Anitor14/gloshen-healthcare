import { createClient } from '@supabase/supabase-js';

// Types and Interfaces
export interface MLMTreeNode {
  uin: string;
  firstName: string;
  lastName: string;
  userType: string;
  category: string;
  uplineUIN?: string;
  level: number;
  position: string;
  nodeStructure: {
    node: number;
    subnode: string;
    number: number;
  };
  downlines: MLMTreeNode[];
  totalDownlines: number;
  directDownlines: number;
  isActive: boolean;
  registrationDate: string;
  earnings?: {
    totalCommissions: number;
    monthlyCommissions: number;
    bonuses: number;
  };
}

export interface MLMPlacementResult {
  success: boolean;
  placement?: {
    uplineUIN: string;
    level: number;
    position: string;
    nodeStructure: {
      node: number;
      subnode: string;
      number: number;
    };
  };
  errors: string[];
  warnings: string[];
}

export interface MLMTreeStats {
  totalUsers: number;
  totalLevels: number;
  userTypeBreakdown: Record<string, number>;
  categoryBreakdown: Record<string, number>;
  activeUsers: number;
  inactiveUsers: number;
  averageDownlinesPerUser: number;
  topPerformers: {
    uin: string;
    name: string;
    totalDownlines: number;
    totalCommissions: number;
  }[];
}

export interface MLMSearchCriteria {
  userType?: string;
  category?: string;
  level?: number;
  uplineUIN?: string;
  isActive?: boolean;
  minDownlines?: number;
  maxDownlines?: number;
  registrationDateFrom?: string;
  registrationDateTo?: string;
}

/**
 * Enhanced MLM Tree Placement Service
 * Handles UINS format P-MD1a12 and advanced MLM tree operations
 */
export class MLMTreePlacementService {
  private supabase: any;

  constructor(supabaseUrl: string, supabaseKey: string) {
    this.supabase = createClient(supabaseUrl, supabaseKey);
  }

  /**
   * Place user in MLM tree with enhanced logic
   */
  async placeUserInMLMTree(
    userUIN: string,
    uplineUIN?: string,
    forcePosition?: { node: number; subnode: string; number: number }
  ): Promise<MLMPlacementResult> {
    try {
      // Get user details
      const { data: user, error: userError } = await this.supabase
        .from('secure_registrations')
        .select('*')
        .eq('uin', userUIN)
        .eq('is_active', true)
        .single();

      if (userError || !user) {
        return {
          success: false,
          errors: ['User not found or inactive'],
          warnings: []
        };
      }

      // Validate upline if provided
      let validatedUpline = null;
      if (uplineUIN) {
        const { data: upline, error: uplineError } = await this.supabase
          .from('secure_registrations')
          .select('*')
          .eq('uin', uplineUIN)
          .eq('is_active', true)
          .single();

        if (uplineError || !upline) {
          return {
            success: false,
            errors: ['Invalid upline UINS ID or upline not found'],
            warnings: []
          };
        }

        validatedUpline = upline;
      }

      // Parse UINS to get node structure
      const nodeStructure = this.parseUINSNodeStructure(userUIN);
      if (!nodeStructure) {
        return {
          success: false,
          errors: ['Invalid UINS format for MLM placement'],
          warnings: []
        };
      }

      // Determine placement level
      let level = 1;
      if (validatedUpline) {
        const uplineLevel = await this.getUserLevel(uplineUIN!);
        level = uplineLevel + 1;
      }

      // Create MLM relationship record
      const placementData = {
        user_uin: userUIN,
        upline_uin: uplineUIN || null,
        level: level,
        position: `${nodeStructure.node}${nodeStructure.subnode}${nodeStructure.number}`,
        node_number: nodeStructure.node,
        subnode_letter: nodeStructure.subnode,
        sequence_number: nodeStructure.number,
        is_active: true,
        placement_date: new Date().toISOString()
      };

      const { error: placementError } = await this.supabase
        .from('mlm_tree_relationships')
        .insert(placementData);

      if (placementError) {
        console.error('MLM placement error:', placementError);
        return {
          success: false,
          errors: [`Failed to place user in MLM tree: ${placementError.message}`],
          warnings: []
        };
      }

      // Update user's MLM status
      await this.supabase
        .from('secure_registrations')
        .update({ 
          has_mlm_placement: true,
          mlm_level: level,
          updated_at: new Date().toISOString()
        })
        .eq('uin', userUIN);

      return {
        success: true,
        placement: {
          uplineUIN: uplineUIN || 'ROOT',
          level,
          position: `${nodeStructure.node}${nodeStructure.subnode}${nodeStructure.number}`,
          nodeStructure
        },
        errors: [],
        warnings: uplineUIN ? [] : ['User placed at root level (no upline specified)']
      };

    } catch (error) {
      console.error('MLM placement service error:', error);
      return {
        success: false,
        errors: [`System error during MLM placement: ${error instanceof Error ? error.message : 'Unknown error'}`],
        warnings: []
      };
    }
  }

  /**
   * Parse UINS to extract node structure (P-MD1a12 format)
   */
  private parseUINSNodeStructure(uin: string): { node: number; subnode: string; number: number } | null {
    try {
      // Expected format: P-MD1a12, T-EN2b5, etc.
      const match = uin.match(/^[A-Z]-[A-Z]{2,}(\d+)([a-z])(\d+)$/);
      
      if (!match) {
        return null;
      }

      const [, nodeStr, subnode, numberStr] = match;
      
      return {
        node: parseInt(nodeStr, 10),
        subnode: subnode,
        number: parseInt(numberStr, 10)
      };
    } catch (error) {
      console.error('UINS parsing error:', error);
      return null;
    }
  }

  /**
   * Get user's current level in MLM tree
   */
  async getUserLevel(uin: string): Promise<number> {
    try {
      const { data, error } = await this.supabase
        .from('mlm_tree_relationships')
        .select('level')
        .eq('user_uin', uin)
        .eq('is_active', true)
        .single();

      if (error || !data) {
        return 0; // Root level
      }

      return data.level;
    } catch (error) {
      console.error('Get user level error:', error);
      return 0;
    }
  }

  /**
   * Get complete MLM tree for a user
   */
  async getMLMTree(rootUIN: string, maxDepth: number = 5): Promise<MLMTreeNode | null> {
    try {
      const rootUser = await this.getUserDetails(rootUIN);
      if (!rootUser) {
        return null;
      }

      const tree = await this.buildMLMTreeRecursive(rootUser, 0, maxDepth);
      return tree;
    } catch (error) {
      console.error('Get MLM tree error:', error);
      return null;
    }
  }

  /**
   * Build MLM tree recursively
   */
  private async buildMLMTreeRecursive(
    user: any,
    currentDepth: number,
    maxDepth: number
  ): Promise<MLMTreeNode> {
    const nodeStructure = this.parseUINSNodeStructure(user.uin) || { node: 0, subnode: 'a', number: 0 };
    
    const treeNode: MLMTreeNode = {
      uin: user.uin,
      firstName: user.first_name,
      lastName: user.last_name,
      userType: user.user_type,
      category: user.category,
      uplineUIN: user.upline_uin,
      level: user.mlm_level || 0,
      position: `${nodeStructure.node}${nodeStructure.subnode}${nodeStructure.number}`,
      nodeStructure,
      downlines: [],
      totalDownlines: 0,
      directDownlines: 0,
      isActive: user.is_active,
      registrationDate: user.created_at
    };

    // Get direct downlines if not at max depth
    if (currentDepth < maxDepth) {
      const downlines = await this.getDirectDownlines(user.uin);
      
      for (const downline of downlines) {
        const downlineNode = await this.buildMLMTreeRecursive(downline, currentDepth + 1, maxDepth);
        treeNode.downlines.push(downlineNode);
      }
    }

    // Calculate statistics
    treeNode.directDownlines = treeNode.downlines.length;
    treeNode.totalDownlines = await this.getTotalDownlines(user.uin);

    return treeNode;
  }

  /**
   * Get user details
   */
  private async getUserDetails(uin: string): Promise<any> {
    try {
      const { data, error } = await this.supabase
        .from('secure_registrations')
        .select(`
          *,
          mlm_tree_relationships!inner(
            level,
            position,
            upline_uin
          )
        `)
        .eq('uin', uin)
        .eq('is_active', true)
        .single();

      if (error) {
        console.error('Get user details error:', error);
        return null;
      }

      return {
        ...data,
        mlm_level: data.mlm_tree_relationships?.level || 0,
        upline_uin: data.mlm_tree_relationships?.upline_uin
      };
    } catch (error) {
      console.error('Get user details error:', error);
      return null;
    }
  }

  /**
   * Get direct downlines
   */
  private async getDirectDownlines(uplineUIN: string): Promise<any[]> {
    try {
      const { data, error } = await this.supabase
        .from('secure_registrations')
        .select(`
          *,
          mlm_tree_relationships!inner(
            level,
            position,
            upline_uin
          )
        `)
        .eq('mlm_tree_relationships.upline_uin', uplineUIN)
        .eq('is_active', true)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Get direct downlines error:', error);
        return [];
      }

      return data.map(user => ({
        ...user,
        mlm_level: user.mlm_tree_relationships?.level || 0,
        upline_uin: user.mlm_tree_relationships?.upline_uin
      }));
    } catch (error) {
      console.error('Get direct downlines error:', error);
      return [];
    }
  }

  /**
   * Get total downlines count
   */
  async getTotalDownlines(uin: string): Promise<number> {
    try {
      // Get all users in the downline tree
      const { count, error } = await this.supabase
        .from('mlm_tree_relationships')
        .select('*', { count: 'exact', head: true })
        .or(`upline_uin.eq.${uin},upline_uin.in.(${await this.getAllDownlineUINs(uin)})`)
        .eq('is_active', true);

      if (error) {
        console.error('Get total downlines error:', error);
        return 0;
      }

      return count || 0;
    } catch (error) {
      console.error('Get total downlines error:', error);
      return 0;
    }
  }

  /**
   * Get all downline UINs recursively
   */
  private async getAllDownlineUINs(uin: string): Promise<string> {
    try {
      const { data, error } = await this.supabase
        .from('mlm_tree_relationships')
        .select('user_uin')
        .eq('upline_uin', uin)
        .eq('is_active', true);

      if (error || !data || data.length === 0) {
        return '';
      }

      const directDownlines = data.map(d => d.user_uin);
      let allDownlines = [...directDownlines];

      // Recursively get downlines of downlines
      for (const downlineUIN of directDownlines) {
        const subDownlines = await this.getAllDownlineUINs(downlineUIN);
        if (subDownlines) {
          allDownlines.push(...subDownlines.split(',').filter(u => u.trim()));
        }
      }

      return allDownlines.join(',');
    } catch (error) {
      console.error('Get all downline UINs error:', error);
      return '';
    }
  }

  /**
   * Get upline chain
   */
  async getUplineChain(uin: string): Promise<MLMTreeNode[]> {
    try {
      const chain: MLMTreeNode[] = [];
      let currentUIN = uin;

      while (currentUIN) {
        const user = await this.getUserDetails(currentUIN);
        if (!user) break;

        const nodeStructure = this.parseUINSNodeStructure(user.uin) || { node: 0, subnode: 'a', number: 0 };
        
        chain.push({
          uin: user.uin,
          firstName: user.first_name,
          lastName: user.last_name,
          userType: user.user_type,
          category: user.category,
          uplineUIN: user.upline_uin,
          level: user.mlm_level || 0,
          position: `${nodeStructure.node}${nodeStructure.subnode}${nodeStructure.number}`,
          nodeStructure,
          downlines: [],
          totalDownlines: await this.getTotalDownlines(user.uin),
          directDownlines: 0,
          isActive: user.is_active,
          registrationDate: user.created_at
        });

        currentUIN = user.upline_uin;
      }

      return chain.reverse(); // Return from root to current user
    } catch (error) {
      console.error('Get upline chain error:', error);
      return [];
    }
  }

  /**
   * Search MLM tree with criteria
   */
  async searchMLMTree(criteria: MLMSearchCriteria): Promise<MLMTreeNode[]> {
    try {
      let query = this.supabase
        .from('secure_registrations')
        .select(`
          *,
          mlm_tree_relationships(
            level,
            position,
            upline_uin
          )
        `)
        .eq('is_active', true);

      // Apply filters
      if (criteria.userType) {
        query = query.eq('user_type', criteria.userType);
      }
      if (criteria.category) {
        query = query.eq('category', criteria.category);
      }
      if (criteria.uplineUIN) {
        query = query.eq('mlm_tree_relationships.upline_uin', criteria.uplineUIN);
      }
      if (criteria.level) {
        query = query.eq('mlm_tree_relationships.level', criteria.level);
      }
      if (criteria.registrationDateFrom) {
        query = query.gte('created_at', criteria.registrationDateFrom);
      }
      if (criteria.registrationDateTo) {
        query = query.lte('created_at', criteria.registrationDateTo);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) {
        console.error('Search MLM tree error:', error);
        return [];
      }

      // Convert to MLMTreeNode format
      const results: MLMTreeNode[] = [];
      for (const user of data || []) {
        const nodeStructure = this.parseUINSNodeStructure(user.uin) || { node: 0, subnode: 'a', number: 0 };
        const totalDownlines = await this.getTotalDownlines(user.uin);
        
        // Apply downlines filter
        if (criteria.minDownlines && totalDownlines < criteria.minDownlines) continue;
        if (criteria.maxDownlines && totalDownlines > criteria.maxDownlines) continue;
        
        results.push({
          uin: user.uin,
          firstName: user.first_name,
          lastName: user.last_name,
          userType: user.user_type,
          category: user.category,
          uplineUIN: user.mlm_tree_relationships?.upline_uin,
          level: user.mlm_tree_relationships?.level || 0,
          position: `${nodeStructure.node}${nodeStructure.subnode}${nodeStructure.number}`,
          nodeStructure,
          downlines: [],
          totalDownlines,
          directDownlines: 0,
          isActive: user.is_active,
          registrationDate: user.created_at
        });
      }

      return results;
    } catch (error) {
      console.error('Search MLM tree error:', error);
      return [];
    }
  }

  /**
   * Get MLM tree statistics
   */
  async getMLMTreeStats(): Promise<MLMTreeStats> {
    try {
      // Get total users
      const { count: totalUsers } = await this.supabase
        .from('secure_registrations')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true);

      // Get user type breakdown
      const { data: userTypes } = await this.supabase
        .from('secure_registrations')
        .select('user_type')
        .eq('is_active', true);

      const userTypeBreakdown: Record<string, number> = {};
      userTypes?.forEach(user => {
        userTypeBreakdown[user.user_type] = (userTypeBreakdown[user.user_type] || 0) + 1;
      });

      // Get category breakdown
      const { data: categories } = await this.supabase
        .from('secure_registrations')
        .select('category')
        .eq('is_active', true);

      const categoryBreakdown: Record<string, number> = {};
      categories?.forEach(user => {
        categoryBreakdown[user.category] = (categoryBreakdown[user.category] || 0) + 1;
      });

      // Get max level
      const { data: maxLevelData } = await this.supabase
        .from('mlm_tree_relationships')
        .select('level')
        .eq('is_active', true)
        .order('level', { ascending: false })
        .limit(1);

      const totalLevels = maxLevelData?.[0]?.level || 0;

      // Get top performers (users with most downlines)
      const { data: topPerformersData } = await this.supabase
        .from('secure_registrations')
        .select(`
          uin,
          first_name,
          last_name,
          mlm_tree_relationships(
            level
          )
        `)
        .eq('is_active', true)
        .limit(10);

      const topPerformers = [];
      for (const user of topPerformersData || []) {
        const totalDownlines = await this.getTotalDownlines(user.uin);
        topPerformers.push({
          uin: user.uin,
          name: `${user.first_name} ${user.last_name}`,
          totalDownlines,
          totalCommissions: 0 // TODO: Implement commission calculation
        });
      }

      topPerformers.sort((a, b) => b.totalDownlines - a.totalDownlines);

      return {
        totalUsers: totalUsers || 0,
        totalLevels,
        userTypeBreakdown,
        categoryBreakdown,
        activeUsers: totalUsers || 0,
        inactiveUsers: 0,
        averageDownlinesPerUser: totalUsers ? topPerformers.reduce((sum, p) => sum + p.totalDownlines, 0) / totalUsers : 0,
        topPerformers: topPerformers.slice(0, 5)
      };
    } catch (error) {
      console.error('Get MLM tree stats error:', error);
      return {
        totalUsers: 0,
        totalLevels: 0,
        userTypeBreakdown: {},
        categoryBreakdown: {},
        activeUsers: 0,
        inactiveUsers: 0,
        averageDownlinesPerUser: 0,
        topPerformers: []
      };
    }
  }

  /**
   * Move user to different upline (admin function)
   */
  async moveUserToNewUpline(
    userUIN: string,
    newUplineUIN: string,
    adminUIN: string
  ): Promise<{ success: boolean; errors: string[] }> {
    try {
      // Validate admin permissions (implement as needed)
      // Validate new upline exists
      const { data: newUpline, error: uplineError } = await this.supabase
        .from('secure_registrations')
        .select('*')
        .eq('uin', newUplineUIN)
        .eq('is_active', true)
        .single();

      if (uplineError || !newUpline) {
        return {
          success: false,
          errors: ['New upline not found or inactive']
        };
      }

      // Update MLM relationship
      const { error: updateError } = await this.supabase
        .from('mlm_tree_relationships')
        .update({
          upline_uin: newUplineUIN,
          updated_at: new Date().toISOString()
        })
        .eq('user_uin', userUIN);

      if (updateError) {
        return {
          success: false,
          errors: [`Failed to move user: ${updateError.message}`]
        };
      }

      // Log the change for audit
      await this.supabase
        .from('registration_audit_log')
        .insert({
          user_type: 'ADMIN_ACTION',
          registration_status: 'MLM_MOVE',
          failure_reason: `User ${userUIN} moved to new upline ${newUplineUIN} by admin ${adminUIN}`,
          risk_level: 'LOW'
        });

      return {
        success: true,
        errors: []
      };
    } catch (error) {
      console.error('Move user error:', error);
      return {
        success: false,
        errors: [`System error: ${error instanceof Error ? error.message : 'Unknown error'}`]
      };
    }
  }
}

// Export singleton instance
export const mlmTreePlacementService = new MLMTreePlacementService(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);