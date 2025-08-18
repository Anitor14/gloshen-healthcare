// Enhanced UINS (Unique Identification Number System) for MLM
// Supports user type differentiation and professional categories
// Format Examples: P-MD1a12, T-GN2b34, E-HR3c56, C-ST4d78, S-UG5e90

export type UserType = 'PROFESSIONAL' | 'TUTOR' | 'EMPLOYER' | 'CLIENT' | 'STUDENT';

export type ProfessionType = 
  | 'MD' // Medical Doctor
  | 'DN' // Dentist
  | 'NR' // Nurse
  | 'PH' // Pharmacist
  | 'OP' // Optometrist
  | 'PT' // Physiotherapist
  | 'PY' // Physical Therapist
  | 'ML' // Medical Laboratory Scientist
  | 'CP' // Clinical Psychologist
  | 'HS' // Environmental, Health & Safety (HSE) Professional
  | 'OT'; // Other (disabled for now)

export type TutorCategory =
  | 'GN' // General
  | 'MD' // Medical
  | 'SC' // Science
  | 'EN' // Engineering
  | 'BU' // Business
  | 'LA' // Language
  | 'AR' // Arts
  | 'IT' // Information Technology
  | 'MA' // Mathematics
  | 'HI' // History
  | 'LI'; // Literature

export type EmployerCategory =
  | 'HR' // Healthcare
  | 'ED' // Education
  | 'TE' // Technology
  | 'FI' // Finance
  | 'MF' // Manufacturing
  | 'RE' // Retail
  | 'CO' // Construction
  | 'AG' // Agriculture
  | 'TR' // Transportation
  | 'HO' // Hospitality
  | 'GV' // Government
  | 'NP' // Non-Profit
  | 'GN'; // General

export type ClientCategory =
  | 'IN' // Individual
  | 'SM' // Small Business
  | 'CO' // Corporation
  | 'NP' // Non-Profit
  | 'GV' // Government
  | 'ST' // Startup
  | 'FR' // Freelancer
  | 'GN'; // General

export type StudentLevel =
  | 'UG' // Undergraduate
  | 'PG' // Postgraduate
  | 'PH' // PhD
  | 'HS' // High School
  | 'MS' // Middle School
  | 'EL' // Elementary
  | 'CE' // Continuing Education
  | 'GN'; // General

export interface UINSUser {
  uins: string;
  email?: string;
  phoneNumber?: string;
  firstName: string;
  lastName: string;
  userType: UserType;
  category: ProfessionType | TutorCategory | EmployerCategory | ClientCategory | StudentLevel;
  uplineUINS?: string;
  downlines: string[];
  registrationDate: Date;
  isActive: boolean;
  totalEarnings: number;
  mlmLevel: number;
  hasFullRegistration: boolean; // true if both email and phone provided
  affiliateNumber?: string; // For professionals who need to reference existing UINS
}

export interface MLMTreeNode {
  uins: string;
  user: UINSUser;
  upline?: MLMTreeNode;
  downlines: MLMTreeNode[];
  level: number;
  totalDownlines: number;
  directDownlines: number;
}

export interface RegistrationResult {
  success: boolean;
  uins?: string;
  hasFullRegistration?: boolean;
  assignedToMLMTree?: boolean;
  error?: string;
  warnings?: string[];
}

export class UINSSystem {
  private users: Map<string, UINSUser> = new Map();
  private emailToUINS: Map<string, string> = new Map();
  private phoneToUINS: Map<string, string> = new Map();
  private partialRegistrations: Map<string, UINSUser> = new Map(); // Users with only email OR phone
  
  // Sequence counters for each user type
  private sequences: Map<UserType, {
    currentNode: number;
    currentSubnode: string;
    currentNumber: number;
  }> = new Map();

  // NUMERO UNO - The first user (organization account)
  public static readonly NUMERO_UNO_UINS = 'P-GN1a1';

  constructor() {
    this.initializeSequences();
    this.initializeNumeroUno();
  }

  private initializeSequences(): void {
    const userTypes: UserType[] = ['PROFESSIONAL', 'TUTOR', 'EMPLOYER', 'CLIENT', 'STUDENT'];
    userTypes.forEach(type => {
      this.sequences.set(type, {
        currentNode: 1,
        currentSubnode: 'a',
        currentNumber: 1
      });
    });
  }

  private initializeNumeroUno(): void {
    const numeroUno: UINSUser = {
      uins: UINSSystem.NUMERO_UNO_UINS,
      email: 'admin@glohsen.com',
      phoneNumber: '+1000000000',
      firstName: 'GLOHSEN',
      lastName: 'Organization',
      userType: 'PROFESSIONAL',
      category: 'GN',
      downlines: [],
      registrationDate: new Date('2024-01-01'),
      isActive: true,
      totalEarnings: 0,
      mlmLevel: 0,
      hasFullRegistration: true
    };

    this.users.set(UINSSystem.NUMERO_UNO_UINS, numeroUno);
    this.emailToUINS.set(numeroUno.email!, UINSSystem.NUMERO_UNO_UINS);
    this.phoneToUINS.set(numeroUno.phoneNumber!, UINSSystem.NUMERO_UNO_UINS);
  }

  private getUserTypePrefix(userType: UserType): string {
    const prefixes = {
      'PROFESSIONAL': 'P',
      'TUTOR': 'T',
      'EMPLOYER': 'E',
      'CLIENT': 'C',
      'STUDENT': 'S'
    };
    return prefixes[userType];
  }

  private generateNextUINS(userType: UserType, category: string): string {
    const sequence = this.sequences.get(userType)!;
    const prefix = this.getUserTypePrefix(userType);
    
    const uins = `${prefix}-${category}${sequence.currentNode}${sequence.currentSubnode}${sequence.currentNumber}`;
    
    // Increment sequence
    sequence.currentNumber++;
    
    // If number gets too high, move to next subnode
    if (sequence.currentNumber > 99) {
      sequence.currentNumber = 1;
      sequence.currentSubnode = String.fromCharCode(sequence.currentSubnode.charCodeAt(0) + 1);
      
      // If we exhaust subnodes, move to next node
      if (sequence.currentSubnode > 'z') {
        sequence.currentNode++;
        sequence.currentSubnode = 'a';
      }
    }
    
    this.sequences.set(userType, sequence);
    return uins;
  }

  // Check if email is unique across all registrations
  public isEmailUnique(email: string): boolean {
    const normalizedEmail = email.toLowerCase();
    return !this.emailToUINS.has(normalizedEmail) && 
           !Array.from(this.partialRegistrations.values()).some(user => 
             user.email?.toLowerCase() === normalizedEmail
           );
  }

  // Check if phone is unique across all registrations
  public isPhoneUnique(phoneNumber: string): boolean {
    return !this.phoneToUINS.has(phoneNumber) && 
           !Array.from(this.partialRegistrations.values()).some(user => 
             user.phoneNumber === phoneNumber
           );
  }

  // Validate upline UINS exists and is active
  public validateUplineUINS(uplineUINS: string): boolean {
    const uplineUser = this.users.get(uplineUINS);
    return uplineUser !== undefined && uplineUser.isActive;
  }

  // Check if user has existing UINS with email or phone
  public findExistingUINS(email?: string, phoneNumber?: string): string | null {
    if (email) {
      const existingUINS = this.emailToUINS.get(email.toLowerCase());
      if (existingUINS) return existingUINS;
    }
    
    if (phoneNumber) {
      const existingUINS = this.phoneToUINS.get(phoneNumber);
      if (existingUINS) return existingUINS;
    }
    
    return null;
  }

  // Register new user with enhanced logic for partial vs full registration
  public registerUser(
    firstName: string,
    lastName: string,
    userType: UserType,
    category: ProfessionType | TutorCategory | EmployerCategory | ClientCategory | StudentLevel,
    email?: string,
    phoneNumber?: string,
    uplineUINS?: string,
    affiliateNumber?: string
  ): RegistrationResult {
    const warnings: string[] = [];
    
    // Validate professional registration requirements
    if (userType === 'PROFESSIONAL') {
      if (!affiliateNumber) {
        return {
          success: false,
          error: 'Professionals must provide an existing UINS ID/affiliate number'
        };
      }
      
      if (!this.validateUplineUINS(affiliateNumber)) {
        return {
          success: false,
          error: 'Invalid affiliate number provided'
        };
      }
      
      if (!email || !phoneNumber) {
        return {
          success: false,
          error: 'Professionals must provide both email and phone number'
        };
      }
    }
    
    // Check if at least email or phone is provided
    if (!email && !phoneNumber) {
      return {
        success: false,
        error: 'At least email or phone number must be provided'
      };
    }
    
    // Check for existing UINS
    const existingUINS = this.findExistingUINS(email, phoneNumber);
    if (existingUINS) {
      return {
        success: false,
        error: 'User already registered with this email or phone number'
      };
    }
    
    // Validate uniqueness
    if (email && !this.isEmailUnique(email)) {
      return {
        success: false,
        error: 'Email address already registered'
      };
    }
    
    if (phoneNumber && !this.isPhoneUnique(phoneNumber)) {
      return {
        success: false,
        error: 'Phone number already registered'
      };
    }
    
    // Determine if this is a full registration
    const hasFullRegistration = !!(email && phoneNumber);
    
    // Generate UINS
    const uins = this.generateNextUINS(userType, category as string);
    
    // Create user object
    const newUser: UINSUser = {
      uins,
      email,
      phoneNumber,
      firstName,
      lastName,
      userType,
      category,
      uplineUINS: hasFullRegistration ? (uplineUINS || affiliateNumber || UINSSystem.NUMERO_UNO_UINS) : undefined,
      downlines: [],
      registrationDate: new Date(),
      isActive: true,
      totalEarnings: 0,
      mlmLevel: hasFullRegistration ? 1 : 0,
      hasFullRegistration,
      affiliateNumber
    };
    
    let assignedToMLMTree = false;
    
    if (hasFullRegistration) {
      // Full registration - assign to MLM tree
      this.users.set(uins, newUser);
      
      if (email) this.emailToUINS.set(email.toLowerCase(), uins);
      if (phoneNumber) this.phoneToUINS.set(phoneNumber, uins);
      
      // Add to upline's downlines
      if (newUser.uplineUINS) {
        const uplineUser = this.users.get(newUser.uplineUINS);
        if (uplineUser) {
          uplineUser.downlines.push(uins);
          assignedToMLMTree = true;
        }
      }
    } else {
      // Partial registration - store separately
      this.partialRegistrations.set(uins, newUser);
      warnings.push('User registered with partial information. UINS ID assigned but not added to MLM tree. Provide both email and phone to complete registration.');
    }
    
    return {
      success: true,
      uins,
      hasFullRegistration,
      assignedToMLMTree,
      warnings: warnings.length > 0 ? warnings : undefined
    };
  }
  
  // Upgrade partial registration to full registration
  public upgradeToFullRegistration(
    uins: string,
    email?: string,
    phoneNumber?: string,
    uplineUINS?: string
  ): RegistrationResult {
    const partialUser = this.partialRegistrations.get(uins);
    if (!partialUser) {
      return {
        success: false,
        error: 'UINS not found in partial registrations'
      };
    }
    
    // Update missing information
    if (email && !partialUser.email) {
      if (!this.isEmailUnique(email)) {
        return {
          success: false,
          error: 'Email address already registered'
        };
      }
      partialUser.email = email;
    }
    
    if (phoneNumber && !partialUser.phoneNumber) {
      if (!this.isPhoneUnique(phoneNumber)) {
        return {
          success: false,
          error: 'Phone number already registered'
        };
      }
      partialUser.phoneNumber = phoneNumber;
    }
    
    // Check if now has full registration
    if (partialUser.email && partialUser.phoneNumber) {
      partialUser.hasFullRegistration = true;
      partialUser.uplineUINS = uplineUINS || UINSSystem.NUMERO_UNO_UINS;
      partialUser.mlmLevel = 1;
      
      // Move to full users
      this.users.set(uins, partialUser);
      this.partialRegistrations.delete(uins);
      
      // Update mappings
      this.emailToUINS.set(partialUser.email.toLowerCase(), uins);
      this.phoneToUINS.set(partialUser.phoneNumber, uins);
      
      // Add to upline's downlines
      const uplineUser = this.users.get(partialUser.uplineUINS!);
      if (uplineUser) {
        uplineUser.downlines.push(uins);
      }
      
      return {
        success: true,
        uins,
        hasFullRegistration: true,
        assignedToMLMTree: true
      };
    }
    
    return {
      success: true,
      uins,
      hasFullRegistration: false,
      assignedToMLMTree: false
    };
  }

  // Get user by UINS
  public getUserByUINS(uins: string): UINSUser | undefined {
    return this.users.get(uins) || this.partialRegistrations.get(uins);
  }

  // Get user by email
  public getUserByEmail(email: string): UINSUser | undefined {
    const uins = this.emailToUINS.get(email.toLowerCase());
    return uins ? this.users.get(uins) : undefined;
  }

  // Get user by phone
  public getUserByPhone(phoneNumber: string): UINSUser | undefined {
    const uins = this.phoneToUINS.get(phoneNumber);
    return uins ? this.users.get(uins) : undefined;
  }

  // Get MLM tree for a user
  public getMLMTree(uins: string): MLMTreeNode | null {
    const user = this.users.get(uins);
    if (!user || !user.hasFullRegistration) return null;

    const buildNode = (currentUINS: string, level: number = 0): MLMTreeNode | null => {
      const currentUser = this.users.get(currentUINS);
      if (!currentUser) return null;

      const node: MLMTreeNode = {
        uins: currentUINS,
        user: currentUser,
        downlines: [],
        level,
        totalDownlines: this.getTotalDownlines(currentUINS),
        directDownlines: currentUser.downlines.length
      };

      // Build downline nodes
      for (const downlineUINS of currentUser.downlines) {
        const downlineNode = buildNode(downlineUINS, level + 1);
        if (downlineNode) {
          downlineNode.upline = node;
          node.downlines.push(downlineNode);
        }
      }

      return node;
    };

    return buildNode(uins);
  }

  private getTotalDownlines(uins: string): number {
    const user = this.users.get(uins);
    if (!user) return 0;

    let total = user.downlines.length;
    for (const downlineUINS of user.downlines) {
      total += this.getTotalDownlines(downlineUINS);
    }
    return total;
  }

  // Get upline chain
  public getUplineChain(uins: string, levels: number = 4): UINSUser[] {
    const chain: UINSUser[] = [];
    let currentUINS = uins;
    let currentLevel = 0;

    while (currentLevel < levels) {
      const user = this.users.get(currentUINS);
      if (!user || !user.uplineUINS) break;

      const uplineUser = this.users.get(user.uplineUINS);
      if (!uplineUser) break;

      chain.push(uplineUser);
      currentUINS = user.uplineUINS;
      currentLevel++;
    }

    return chain;
  }

  // Generate affiliate link
  public generateAffiliateLink(uins: string, baseUrl: string = 'https://glohsen.com'): string {
    return `${baseUrl}/signup?ref=${uins}`;
  }

  // Get all full registrations
  public getAllFullUsers(): UINSUser[] {
    return Array.from(this.users.values());
  }

  // Get all partial registrations
  public getAllPartialUsers(): UINSUser[] {
    return Array.from(this.partialRegistrations.values());
  }

  // Get system statistics
  public getSystemStats() {
    return {
      totalFullUsers: this.users.size,
      totalPartialUsers: this.partialRegistrations.size,
      totalUsers: this.users.size + this.partialRegistrations.size,
      userTypeBreakdown: this.getUserTypeBreakdown(),
      professionBreakdown: this.getProfessionBreakdown()
    };
  }

  private getUserTypeBreakdown() {
    const breakdown: Record<UserType, number> = {
      'PROFESSIONAL': 0,
      'TUTOR': 0,
      'EMPLOYER': 0,
      'CLIENT': 0,
      'STUDENT': 0
    };

    [...this.users.values(), ...this.partialRegistrations.values()].forEach(user => {
      breakdown[user.userType]++;
    });

    return breakdown;
  }

  private getProfessionBreakdown() {
    const breakdown: Record<string, number> = {};

    [...this.users.values(), ...this.partialRegistrations.values()].forEach(user => {
      const key = `${user.userType}-${user.category}`;
      breakdown[key] = (breakdown[key] || 0) + 1;
    });

    return breakdown;
  }

  // Update user earnings
  public updateUserEarnings(uins: string, amount: number): boolean {
    const user = this.users.get(uins);
    if (!user) return false;

    user.totalEarnings += amount;
    return true;
  }
}

export const uinsSystem = new UINSSystem();
export default uinsSystem;