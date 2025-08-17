// UNIQUE IDENTIFICATION NUMBER SYSTEM (UINS)
// Manages the MLM pyramid structure with NUMERO UNO at the top

export interface UINUser {
  uin: string; // Unique Identification Number (e.g., 1A1, 1A2, 1B22, etc.)
  email: string;
  phoneNumber: string;
  firstName: string;
  lastName: string;
  role: string;
  uplineUIN?: string; // Parent in MLM tree
  downlineUINs: string[]; // Direct children in MLM tree
  registrationDate: string;
  totalEarnings: number;
  mlmBonusEarnings: number;
  isActive: boolean;
  preferredCurrency: string;
  metadata?: Record<string, any>;
}

export interface MLMTreeNode {
  user: UINUser;
  children: MLMTreeNode[];
  level: number;
  totalDownlines: number;
  directDownlines: number;
}

export interface MLMTreeStats {
  totalDownlines: number;
  directDownlines: number;
  maxDepth: number;
  generationCounts: Record<number, number>;
}

class UINSystem {
  private users: Map<string, UINUser> = new Map();
  private emailToUIN: Map<string, string> = new Map();
  private phoneToUIN: Map<string, string> = new Map();
  private nextUINCounters: Map<string, number> = new Map();
  
  // NUMERO UNO - The organization's root account
  private readonly NUMERO_UNO_UIN = '1A1';
  
  constructor() {
    this.initializeNumeroUno();
  }

  private initializeNumeroUno(): void {
    if (!this.users.has(this.NUMERO_UNO_UIN)) {
      const numeroUno: UINUser = {
        uin: this.NUMERO_UNO_UIN,
        email: 'expert.contact@glohsen.com',
        phoneNumber: '+1-800-GLOHSEN',
        firstName: 'Expert',
        lastName: 'Contact',
        role: 'organization',
        downlineUINs: [],
        registrationDate: new Date().toISOString(),
        totalEarnings: 0,
        mlmBonusEarnings: 0,
        isActive: true,
        preferredCurrency: 'USD',
        metadata: {
          isNumeroUno: true,
          organizationAccount: true
        }
      };
      
      this.users.set(this.NUMERO_UNO_UIN, numeroUno);
      this.emailToUIN.set(numeroUno.email.toLowerCase(), this.NUMERO_UNO_UIN);
      this.phoneToUIN.set(numeroUno.phoneNumber, this.NUMERO_UNO_UIN);
      
      // Initialize counters
      this.nextUINCounters.set('1A', 2); // Next will be 1A2
    }
  }

  public getNumeroUnoUIN(): string {
    return this.NUMERO_UNO_UIN;
  }

  public isEmailTaken(email: string): boolean {
    return this.emailToUIN.has(email.toLowerCase());
  }

  public isPhoneTaken(phoneNumber: string): boolean {
    return this.phoneToUIN.has(phoneNumber);
  }

  // Check if UIN exists
  public isUINTaken(uin: string): boolean {
    return this.users.has(uin);
  }

  // Get all active users
  public getActiveUsers(): UINUser[] {
    return Array.from(this.users.values()).filter(user => user.isActive);
  }

  // Update user status
  public updateUserStatus(uin: string, isActive: boolean): boolean {
    const user = this.users.get(uin);
    if (!user) return false;
    
    user.isActive = isActive;
    return true;
  }

  // Get user's direct downlines
  public getDirectDownlines(uin: string): UINUser[] {
    const user = this.users.get(uin);
    if (!user) return [];
    
    return user.downlineUINs
      .map(downlineUIN => this.users.get(downlineUIN))
      .filter((user): user is UINUser => user !== undefined);
  }

  // Get user's upline
  public getUpline(uin: string): UINUser | undefined {
    const user = this.users.get(uin);
    if (!user || !user.uplineUIN) return undefined;
    
    return this.users.get(user.uplineUIN);
  }

  public generateNextUIN(): string {
    // Generate UIN in format: [Number][Letter][Number]
    // Start with 1A series, then 1B, 1C, etc.
    
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let currentSeries = '1A';
    
    // Find the current series with available slots
    for (let i = 0; i < letters.length; i++) {
      const series = `1${letters[i]}`;
      const counter = this.nextUINCounters.get(series) || 1;
      
      if (counter <= 999999) { // Max 6 digits
        currentSeries = series;
        break;
      }
    }
    
    const counter = this.nextUINCounters.get(currentSeries) || 1;
    const newUIN = `${currentSeries}${counter}`;
    
    // Update counter
    this.nextUINCounters.set(currentSeries, counter + 1);
    
    return newUIN;
  }

  public createUser(
    email: string,
    phoneNumber: string,
    firstName: string,
    lastName: string,
    role: string,
    uplineUIN?: string,
    preferredCurrency: string = 'USD'
  ): { success: boolean; uin?: string; error?: string } {
    
    // Validate unique email and phone
    if (this.isEmailTaken(email)) {
      return { success: false, error: 'Email already registered' };
    }
    
    if (this.isPhoneTaken(phoneNumber)) {
      return { success: false, error: 'Phone number already registered' };
    }
    
    // Validate upline exists (if provided)
    if (uplineUIN && !this.users.has(uplineUIN)) {
      return { success: false, error: 'Invalid upline UIN' };
    }
    
    // If no upline provided, assign to NUMERO UNO
    const finalUplineUIN = uplineUIN || this.NUMERO_UNO_UIN;
    
    // Generate new UIN
    const newUIN = this.generateNextUIN();
    
    // Create user
    const newUser: UINUser = {
      uin: newUIN,
      email: email.toLowerCase(),
      phoneNumber,
      firstName,
      lastName,
      role,
      uplineUIN: finalUplineUIN,
      downlineUINs: [],
      registrationDate: new Date().toISOString(),
      totalEarnings: 0,
      mlmBonusEarnings: 0,
      isActive: true,
      preferredCurrency
    };
    
    // Add to maps
    this.users.set(newUIN, newUser);
    this.emailToUIN.set(email.toLowerCase(), newUIN);
    this.phoneToUIN.set(phoneNumber, newUIN);
    
    // Update upline's downlines
    const upline = this.users.get(finalUplineUIN);
    if (upline) {
      upline.downlineUINs.push(newUIN);
    }
    
    return { success: true, uin: newUIN };
  }

  public getUserByUIN(uin: string): UINUser | undefined {
    return this.users.get(uin);
  }

  public getUserByEmail(email: string): UINUser | undefined {
    const uin = this.emailToUIN.get(email.toLowerCase());
    return uin ? this.users.get(uin) : undefined;
  }

  public getUserByPhone(phoneNumber: string): UINUser | undefined {
    const uin = this.phoneToUIN.get(phoneNumber);
    return uin ? this.users.get(uin) : undefined;
  }

  public getUplineChain(uin: string, maxLevels: number = 4): UINUser[] {
    const chain: UINUser[] = [];
    let currentUIN = uin;
    let levels = 0;
    
    while (levels < maxLevels) {
      const user = this.users.get(currentUIN);
      if (!user || !user.uplineUIN) break;
      
      const upline = this.users.get(user.uplineUIN);
      if (!upline) break;
      
      chain.push(upline);
      currentUIN = user.uplineUIN;
      levels++;
    }
    
    return chain;
  }

  public getMLMTree(rootUIN: string): MLMTreeStats | null {
    const rootUser = this.users.get(rootUIN);
    if (!rootUser) return null;
    
    const stats: MLMTreeStats = {
      totalDownlines: 0,
      directDownlines: rootUser.downlineUINs.length,
      maxDepth: 0,
      generationCounts: {}
    };
    
    const calculateTreeStats = (uin: string, level: number): number => {
      const user = this.users.get(uin);
      if (!user) return 0;
      
      stats.maxDepth = Math.max(stats.maxDepth, level);
      stats.generationCounts[level] = (stats.generationCounts[level] || 0) + 1;
      
      let totalCount = 1; // Count current user
      
      for (const downlineUIN of user.downlineUINs) {
        totalCount += calculateTreeStats(downlineUIN, level + 1);
      }
      
      return totalCount;
    };
    
    // Calculate total downlines (excluding root)
    for (const downlineUIN of rootUser.downlineUINs) {
      stats.totalDownlines += calculateTreeStats(downlineUIN, 1);
    }
    
    return stats;
  }

  public updateUserEarnings(uin: string, amount: number, isMlmBonus: boolean = false): boolean {
    const user = this.users.get(uin);
    if (!user) return false;
    
    user.totalEarnings += amount;
    if (isMlmBonus) {
      user.mlmBonusEarnings += amount;
    }
    
    return true;
  }

  public getAllUsers(): UINUser[] {
    return Array.from(this.users.values());
  }

  public getUserCount(): number {
    return this.users.size;
  }

  public deleteUser(uin: string): boolean {
    const user = this.users.get(uin);
    if (!user || uin === this.NUMERO_UNO_UIN) {
      return false; // Cannot delete NUMERO UNO
    }
    
    // Remove from upline's downlines
    if (user.uplineUIN) {
      const upline = this.users.get(user.uplineUIN);
      if (upline) {
        upline.downlineUINs = upline.downlineUINs.filter(d => d !== uin);
      }
    }
    
    // Reassign downlines to upline or NUMERO UNO
    const reassignTarget = user.uplineUIN || this.NUMERO_UNO_UIN;
    const reassignUser = this.users.get(reassignTarget);
    
    if (reassignUser) {
      for (const downlineUIN of user.downlineUINs) {
        const downline = this.users.get(downlineUIN);
        if (downline) {
          downline.uplineUIN = reassignTarget;
          reassignUser.downlineUINs.push(downlineUIN);
        }
      }
    }
    
    // Remove from all maps
    this.users.delete(uin);
    this.emailToUIN.delete(user.email);
    this.phoneToUIN.delete(user.phoneNumber);
    
    return true;
  }

  public validateMLMIntegrity(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    // Check NUMERO UNO exists
    if (!this.users.has(this.NUMERO_UNO_UIN)) {
      errors.push('NUMERO UNO user missing');
    }
    
    // Check all users have valid uplines (except NUMERO UNO)
    for (const [uin, user] of this.users) {
      if (uin !== this.NUMERO_UNO_UIN) {
        if (!user.uplineUIN) {
          errors.push(`User ${uin} has no upline`);
        } else if (!this.users.has(user.uplineUIN)) {
          errors.push(`User ${uin} has invalid upline ${user.uplineUIN}`);
        }
      }
    }
    
    // Check for circular references
    for (const [uin] of this.users) {
      const visited = new Set<string>();
      let currentUIN = uin;
      
      while (currentUIN) {
        if (visited.has(currentUIN)) {
          errors.push(`Circular reference detected involving ${uin}`);
          break;
        }
        
        visited.add(currentUIN);
        const user = this.users.get(currentUIN);
        currentUIN = user?.uplineUIN || '';
        
        if (currentUIN === this.NUMERO_UNO_UIN) break;
      }
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
}

export const uinSystem = new UINSystem();
export default uinSystem;