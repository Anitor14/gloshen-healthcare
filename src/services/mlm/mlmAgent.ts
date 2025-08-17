// MLM PURSE-TRANSACTION AI AGENT
// Handles all transactions, purse functionalities, and MLM operations across the platform
// 
// Aim: Manage all MLM transactions, purse operations, and commission distributions
// Input: Transaction requests, user registrations, payment processing
// Output: Processed transactions with MLM bonuses distributed according to pyramid structure
// Logic: 1.25% total MLM bonus (0.25% per upline × 4 levels + remainder to NUMERO UNO)
// Guardrail: Validate UIN uniqueness, enforce email/phone requirements, prevent circular references

import { uinSystem, UINUser } from './uinSystem';
import { quidSystem, QUIDTransaction, QUIDPurse } from './quidSystem';

export interface MLMTransactionRequest {
  fromUIN: string;
  toUIN: string;
  amount: number;
  currency?: string;
  type: 'payment' | 'job_payment' | 'course_payment' | 'withdrawal' | 'deposit';
  description: string;
  escrowId?: string;
}

export interface MLMTransactionResult {
  success: boolean;
  transaction?: QUIDTransaction;
  transactionId?: string;
  error?: string;
  mlmBonuses?: Array<{
    recipientUIN: string;
    amount: number;
    level: number;
  }>;
  netAmount?: number;
  mlmDeduction?: number;
}

export interface MLMStats {
  totalDownlines: number;
  directDownlines: number;
  totalEarnings: number;
  mlmBonusEarnings: number;
  generationLevels: Array<{
    level: number;
    count: number;
    totalEarnings: number;
  }>;
}

export interface MLMUserRegistrationRequest {
  email: string;
  phoneNumber: string;
  firstName: string;
  lastName: string;
  role: string;
  uplineUIN?: string;
  preferredCurrency?: string;
}

export class MLMPurseTransactionAgent {
  private static instance: MLMPurseTransactionAgent;

  private constructor() {
    // Singleton pattern
  }

  public static getInstance(): MLMPurseTransactionAgent {
    if (!MLMPurseTransactionAgent.instance) {
      MLMPurseTransactionAgent.instance = new MLMPurseTransactionAgent();
    }
    return MLMPurseTransactionAgent.instance;
  }

  // Initialize new user in both UIN and QUID systems
  public initializeNewUser(request: MLMUserRegistrationRequest): { success: boolean; uin?: string; error?: string } {
    try {
      const { email, phoneNumber, firstName, lastName, role, uplineUIN, preferredCurrency = 'USD' } = request;
      
      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return { success: false, error: 'Invalid email format' };
      }
      
      // Validate phone number format (basic validation)
      const phoneRegex = /^\+?[1-9]\d{1,14}$/;
      if (!phoneRegex.test(phoneNumber.replace(/[\s-()]/g, ''))) {
        return { success: false, error: 'Invalid phone number format' };
      }
      
      // Check if email or phone already exists
      if (uinSystem.isEmailTaken(email)) {
        return { success: false, error: 'Email already registered in the system' };
      }
      
      if (uinSystem.isPhoneTaken(phoneNumber)) {
        return { success: false, error: 'Phone number already registered in the system' };
      }
      
      // Validate upline UIN if provided
      if (uplineUIN && !uinSystem.getUserByUIN(uplineUIN)) {
        return { success: false, error: 'Invalid upline UIN provided' };
      }
      
      // Create UIN user (will auto-assign to NUMERO UNO if no upline provided)
      const uinResult = uinSystem.createUser(email, phoneNumber, firstName, lastName, role, uplineUIN, preferredCurrency);
      if (!uinResult.success) {
        return uinResult;
      }

      // Create QUID purse for the new user
      quidSystem.createPurse(uinResult.uin!, preferredCurrency);

      return { success: true, uin: uinResult.uin };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error occurred during user initialization' };
    }
  }

  // Process any transaction with automatic MLM bonus distribution
  public processTransaction(request: MLMTransactionRequest): MLMTransactionResult {
    try {
      const { fromUIN, toUIN, amount, type, description, escrowId } = request;

      // Validate transaction permissions
      const validationResult = this.validateTransactionPermissions(fromUIN, toUIN, amount, type);
      if (!validationResult.valid) {
        return { success: false, error: validationResult.error };
      }

      // Get upline chain for MLM bonuses
      const uplineChain = uinSystem.getUplineChain(toUIN, 4).map(u => u.uin);

      // Calculate MLM bonuses first
      const mlmBonuses = this.calculateMLMBonuses(amount, uplineChain);
      
      // Calculate total MLM deduction (1.25% of transaction amount)
      const totalMLMDeduction = amount * 0.0125;
      
      // Calculate net amount after MLM deduction
      const netAmount = amount - totalMLMDeduction;

      let transaction: QUIDTransaction;

      switch (type) {
        case 'payment':
          transaction = quidSystem.processPayment(fromUIN, toUIN, netAmount, description, uplineChain);
          break;

        case 'job_payment':
        case 'course_payment':
          if (!escrowId) {
            return { success: false, error: 'Escrow ID required for job/course payments' };
          }
          transaction = quidSystem.createEscrowTransaction(fromUIN, toUIN, netAmount, description, escrowId);
          break;

        case 'deposit':
          if (!request.currency) {
            return { success: false, error: 'Currency required for deposits' };
          }
          const quidAmount = quidSystem.convertToQUID(netAmount, request.currency);
          transaction = quidSystem.deposit(toUIN, netAmount, request.currency, description);
          break;

        default:
          return { success: false, error: 'Unsupported transaction type' };
      }

      // Distribute MLM bonuses to uplines and NUMERO UNO
      const bonusTransactions: Array<{ recipientUIN: string; amount: number; level: number }> = [];
      
      for (const bonus of mlmBonuses) {
        // Process bonus payment from system to recipient
        const bonusTransaction = quidSystem.processPayment(
          'SYSTEM', // System account for MLM bonuses
          bonus.recipientUIN,
          bonus.amount,
          `MLM Bonus ${bonus.level === 0 ? '(NUMERO UNO)' : `Level ${bonus.level}`} from transaction`,
          []
        );
        
        if (bonusTransaction) {
          // Update earnings in UIN system
          uinSystem.updateUserEarnings(bonus.recipientUIN, bonus.amount);
          
          bonusTransactions.push({
            recipientUIN: bonus.recipientUIN,
            amount: bonus.amount,
            level: bonus.level
          });
        }
      }

      return {
        success: true,
        transaction,
        mlmBonuses: bonusTransactions
      };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  // Release escrow payment (for completed jobs/courses)
  public releaseEscrowPayment(escrowId: string, recipientUIN: string): MLMTransactionResult {
    try {
      const uplineChain = uinSystem.getUplineChain(recipientUIN, 4).map(u => u.uin);
      const transaction = quidSystem.releaseEscrow(escrowId, uplineChain);

      if (!transaction) {
        return { success: false, error: 'Escrow transaction not found or already released' };
      }

      // Calculate MLM bonuses using the enhanced method
      const mlmBonuses = this.calculateMLMBonuses(transaction.amount, uplineChain);

      // Distribute MLM bonuses to uplines and NUMERO UNO
      const bonusTransactions: Array<{ recipientUIN: string; amount: number; level: number }> = [];
      
      for (const bonus of mlmBonuses) {
        // Process bonus payment from system to recipient
        const bonusTransaction = quidSystem.processPayment(
          'SYSTEM', // System account for MLM bonuses
          bonus.recipientUIN,
          bonus.amount,
          `MLM Bonus ${bonus.level === 0 ? '(NUMERO UNO)' : `Level ${bonus.level}`} from escrow release ${escrowId}`,
          []
        );
        
        if (bonusTransaction) {
          // Update earnings in UIN system
          uinSystem.updateUserEarnings(bonus.recipientUIN, bonus.amount);
          
          bonusTransactions.push({
            recipientUIN: bonus.recipientUIN,
            amount: bonus.amount,
            level: bonus.level
          });
        }
      }

      return {
        success: true,
        transaction,
        mlmBonuses: bonusTransactions
      };

    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  // Get user's complete MLM statistics
  public getMLMStats(uin: string): MLMStats | null {
    const user = uinSystem.getUserByUIN(uin);
    if (!user) return null;

    const tree = uinSystem.getMLMTree(uin);
    if (!tree) return null;

    // Calculate generation levels
    const generationLevels: Array<{ level: number; count: number; totalEarnings: number }> = [];
    
    const calculateGenerationStats = (node: any, currentLevel: number, maxLevel: number = 4) => {
      if (currentLevel > maxLevel) return;

      const levelIndex = currentLevel - 1;
      if (!generationLevels[levelIndex]) {
        generationLevels[levelIndex] = { level: currentLevel, count: 0, totalEarnings: 0 };
      }

      generationLevels[levelIndex].count += node.downlines.length;
      
      // Calculate earnings from this generation (simplified)
      node.downlines.forEach((downline: any) => {
        generationLevels[levelIndex].totalEarnings += downline.user.totalEarnings * 0.0025; // 0.25% commission
        calculateGenerationStats(downline, currentLevel + 1, maxLevel);
      });
    };

    calculateGenerationStats(tree, 1);

    // Get MLM bonus earnings from transaction history
    const purse = quidSystem.getPurse(uin);
    const transactions = quidSystem.getTransactionHistory(uin);
    const mlmBonusEarnings = transactions
      .filter(t => t.type === 'bonus' && t.toUIN === uin)
      .reduce((total, t) => total + t.amount, 0);

    return {
      totalDownlines: tree.totalDownlines,
      directDownlines: tree.directDownlines,
      totalEarnings: user.totalEarnings,
      mlmBonusEarnings,
      generationLevels: generationLevels.filter(level => level.count > 0)
    };
  }

  // Get user's purse information
  public getUserPurse(uin: string): QUIDPurse | undefined {
    return quidSystem.getPurse(uin);
  }

  // Get user's transaction history
  public getUserTransactionHistory(uin: string): QUIDTransaction[] {
    return quidSystem.getTransactionHistory(uin);
  }

  // Generate affiliate link for user
  public generateAffiliateLink(uin: string): string {
    return uinSystem.generateAffiliateLink(uin, window.location.origin);
  }

  // Validate affiliate link and extract UIN
  public validateAffiliateLink(affiliateParam: string, uinParam: string): { valid: boolean; uplineUIN?: string } {
    if (affiliateParam !== uinParam) {
      return { valid: false };
    }

    const user = uinSystem.getUserByUIN(uinParam);
    if (!user || !user.isActive) {
      return { valid: false };
    }

    return { valid: true, uplineUIN: uinParam };
  }

  // Get all users for admin dashboard
  public getAllUsers(): UINUser[] {
    return uinSystem.getAllUsers();
  }

  // Get all purses for admin dashboard
  public getAllPurses(): QUIDPurse[] {
    return quidSystem.getAllPurses();
  }

  // Get exchange rates
  public getExchangeRates() {
    return quidSystem.getExchangeRates();
  }

  // Calculate MLM bonuses according to the exact requirements:
  // Total 1.25% of transaction amount
  // 0.25% to each of 4 uplines (if they exist)
  // Remaining amount goes to NUMERO UNO (1A1)
  private calculateMLMBonuses(amount: number, uplineChain: string[]): Array<{ amount: number; level: number; recipientUIN: string }> {
    const totalMLMBonus = amount * 0.0125; // 1.25% total
    const bonusPerUpline = amount * 0.0025; // 0.25% per upline
    const bonuses: Array<{ amount: number; level: number; recipientUIN: string }> = [];
    
    let totalDistributed = 0;
    const numeroUnoUIN = uinSystem.getNumeroUnoUIN();

    // Distribute 0.25% to each of the 4 uplines (if they exist)
    for (let i = 0; i < Math.min(4, uplineChain.length); i++) {
      bonuses.push({
        amount: bonusPerUpline,
        level: i + 1,
        recipientUIN: uplineChain[i]
      });
      totalDistributed += bonusPerUpline;
    }
    
    // Calculate remaining amount for NUMERO UNO
    const remainingForNumeroUno = totalMLMBonus - totalDistributed;
    
    // If NUMERO UNO is also in the upline chain, add the upline bonus to the remaining amount
    const numeroUnoUplineIndex = uplineChain.indexOf(numeroUnoUIN);
    let numeroUnoTotalBonus = remainingForNumeroUno;
    
    if (numeroUnoUplineIndex >= 0 && numeroUnoUplineIndex < 4) {
      // NUMERO UNO gets both upline bonus and remaining bonus
      numeroUnoTotalBonus += bonusPerUpline;
      
      // Remove NUMERO UNO from regular upline bonuses since we'll handle it separately
      const numeroUnoBonusIndex = bonuses.findIndex(b => b.recipientUIN === numeroUnoUIN);
      if (numeroUnoBonusIndex >= 0) {
        bonuses.splice(numeroUnoBonusIndex, 1);
      }
    }
    
    // Add NUMERO UNO bonus (always gets at least the remaining amount)
    if (numeroUnoTotalBonus > 0) {
      bonuses.push({
        amount: numeroUnoTotalBonus,
        level: 0, // Special level for NUMERO UNO
        recipientUIN: numeroUnoUIN
      });
    }

    return bonuses;
  }

  // Security: Validate transaction permissions
  private validateTransactionPermissions(
    fromUIN: string,
    toUIN: string,
    amount: number,
    type: string
  ): { valid: boolean; error?: string } {
    
    const fromUser = uinSystem.getUserByUIN(fromUIN);
    const toUser = uinSystem.getUserByUIN(toUIN);
    const fromPurse = quidSystem.getPurse(fromUIN);

    if (!fromUser || !toUser) {
      return { valid: false, error: 'Invalid user UIN' };
    }

    if (!fromUser.isActive || !toUser.isActive) {
      return { valid: false, error: 'User account is not active' };
    }

    if (!fromPurse || fromPurse.balance < amount) {
      return { valid: false, error: 'Insufficient balance' };
    }

    if (amount <= 0) {
      return { valid: false, error: 'Invalid transaction amount' };
    }

    return { valid: true };
  }

  // Convert currency amounts
  public convertCurrency(amount: number, fromCurrency: string, toCurrency: string): number {
    if (fromCurrency === toCurrency) return amount;
    
    // Convert to QUID first, then to target currency
    const quidAmount = quidSystem.convertToQUID(amount, fromCurrency);
    return quidSystem.convertFromQUID(quidAmount, toCurrency);
  }
}

// Export singleton instance
export const mlmAgent = MLMPurseTransactionAgent.getInstance();
export default mlmAgent;
