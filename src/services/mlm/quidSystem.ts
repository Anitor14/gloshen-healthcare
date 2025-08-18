// QUID PURSE TRANSACTION SYSTEM
// Manages digital currency transactions and purse functionality

export interface QUIDTransaction {
  id: string;
  fromUIN: string;
  toUIN: string;
  amount: number;
  currency: string;
  quidAmount: number; // Amount in QUID (internal currency)
  type: 'payment' | 'job_payment' | 'course_payment' | 'withdrawal' | 'deposit' | 'bonus' | 'mlm_commission';
  description: string;
  timestamp: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled' | 'escrow';
  transactionFee: number;
  mlmBonuses?: Array<{
    recipientUIN: string;
    amount: number;
    level: number;
  }>;
  escrowId?: string;
  metadata?: Record<string, any>;
}

export interface QUIDPurse {
  uin: string;
  balance: number; // Balance in QUID
  currency: string; // Preferred display currency
  frozenAmount: number; // Amount in escrow
  totalEarnings: number;
  totalSpent: number;
  mlmBonusEarnings: number;
  lastTransactionDate?: string;
  isActive: boolean;
}

export interface EscrowTransaction {
  id: string;
  fromUIN: string;
  toUIN: string;
  amount: number;
  description: string;
  createdAt: string;
  expiresAt: string;
  status: 'active' | 'released' | 'cancelled' | 'expired';
  releaseConditions: string[];
}

export class QUIDSystem {
  private purses: Map<string, QUIDPurse> = new Map();
  private transactions: Map<string, QUIDTransaction> = new Map();
  private escrowTransactions: Map<string, EscrowTransaction> = new Map();
  private transactionCounter: number = 1;
  private escrowCounter: number = 1;
  
  // Exchange rates (1 QUID = X currency)
  private exchangeRates: Map<string, number> = new Map([
    ['USD', 1.0],
    ['EUR', 0.85],
    ['GBP', 0.73],
    ['NGN', 1650.0],
    ['GHS', 12.0],
    ['ZAR', 18.5],
    ['KES', 150.0]
  ]);
  
  // Transaction fees (percentage)
  private readonly TRANSACTION_FEE_RATE = 0.015; // 1.5%
  private readonly MLM_BONUS_RATE = 0.0125; // 1.25% total MLM bonus
  private readonly UPLINE_BONUS_RATE = 0.0025; // 0.25% per upline (4 uplines max)
  
  constructor() {
    this.initializeSystem();
  }

  private initializeSystem(): void {
    // Initialize NUMERO UNO purse if it doesn't exist
    const numeroUnoUIN = '1A1';
    if (!this.purses.has(numeroUnoUIN)) {
      this.createPurse(numeroUnoUIN, 'USD');
    }
  }

  public createPurse(uin: string, currency: string = 'USD'): QUIDPurse {
    if (this.purses.has(uin)) {
      return this.purses.get(uin)!;
    }
    
    const purse: QUIDPurse = {
      uin,
      balance: 0,
      currency,
      frozenAmount: 0,
      totalEarnings: 0,
      totalSpent: 0,
      mlmBonusEarnings: 0,
      isActive: true
    };
    
    this.purses.set(uin, purse);
    return purse;
  }

  public getPurse(uin: string): QUIDPurse | undefined {
    return this.purses.get(uin);
  }

  public convertToQUID(amount: number, fromCurrency: string): number {
    const rate = this.exchangeRates.get(fromCurrency.toUpperCase()) || 1.0;
    return amount / rate;
  }

  public convertFromQUID(quidAmount: number, toCurrency: string): number {
    const rate = this.exchangeRates.get(toCurrency.toUpperCase()) || 1.0;
    return quidAmount * rate;
  }

  public processPayment(
    fromUIN: string,
    toUIN: string,
    amount: number,
    description: string,
    uplineChain: string[] = [],
    currency: string = 'USD'
  ): QUIDTransaction {
    
    // Get or create purses
    const fromPurse = this.getPurse(fromUIN) || this.createPurse(fromUIN, currency);
    const toPurse = this.getPurse(toUIN) || this.createPurse(toUIN, currency);
    
    // Convert to QUID
    const quidAmount = this.convertToQUID(amount, currency);
    
    // Calculate transaction fee
    const transactionFee = quidAmount * this.TRANSACTION_FEE_RATE;
    
    // Calculate MLM bonuses (1.25% total)
    const totalMLMBonus = quidAmount * this.MLM_BONUS_RATE;
    const bonusPerUpline = quidAmount * this.UPLINE_BONUS_RATE; // 0.25% per upline
    
    // Validate sender has sufficient balance
    const totalDeduction = quidAmount + transactionFee;
    if (fromPurse.balance < totalDeduction) {
      throw new Error('Insufficient balance');
    }
    
    // Create transaction
    const transactionId = `TXN_${this.transactionCounter++}_${Date.now()}`;
    const transaction: QUIDTransaction = {
      id: transactionId,
      fromUIN,
      toUIN,
      amount,
      currency,
      quidAmount,
      type: 'payment',
      description,
      timestamp: new Date().toISOString(),
      status: 'completed',
      transactionFee,
      mlmBonuses: []
    };
    
    // Process payment
    fromPurse.balance -= totalDeduction;
    fromPurse.totalSpent += quidAmount;
    
    // Calculate net amount after MLM bonuses
    const netAmount = quidAmount - totalMLMBonus;
    toPurse.balance += netAmount;
    toPurse.totalEarnings += netAmount;
    toPurse.lastTransactionDate = transaction.timestamp;
    
    // Distribute MLM bonuses to uplines
    const mlmBonuses: Array<{ recipientUIN: string; amount: number; level: number }> = [];
    let totalBonusDistributed = 0;
    
    // Give 0.25% to each of the 4 uplines
    for (let i = 0; i < Math.min(4, uplineChain.length); i++) {
      const uplineUIN = uplineChain[i];
      const uplinePurse = this.getPurse(uplineUIN) || this.createPurse(uplineUIN);
      
      uplinePurse.balance += bonusPerUpline;
      uplinePurse.totalEarnings += bonusPerUpline;
      uplinePurse.mlmBonusEarnings += bonusPerUpline;
      uplinePurse.lastTransactionDate = transaction.timestamp;
      
      mlmBonuses.push({
        recipientUIN: uplineUIN,
        amount: bonusPerUpline,
        level: i + 1
      });
      
      totalBonusDistributed += bonusPerUpline;
      
      // Create bonus transaction record
      this.createBonusTransaction(uplineUIN, bonusPerUpline, `MLM Level ${i + 1} bonus from ${fromUIN}`, transaction.id);
    }
    
    // Give remaining bonus to NUMERO UNO (including any undistributed amount)
    const numeroUnoUIN = '1A1';
    const remainingBonus = totalMLMBonus - totalBonusDistributed;
    
    if (remainingBonus > 0) {
      const numeroUnoPurse = this.getPurse(numeroUnoUIN) || this.createPurse(numeroUnoUIN);
      numeroUnoPurse.balance += remainingBonus;
      numeroUnoPurse.totalEarnings += remainingBonus;
      numeroUnoPurse.mlmBonusEarnings += remainingBonus;
      numeroUnoPurse.lastTransactionDate = transaction.timestamp;
      
      mlmBonuses.push({
        recipientUIN: numeroUnoUIN,
        amount: remainingBonus,
        level: 0 // Special level for NUMERO UNO
      });
      
      // Create bonus transaction record
      this.createBonusTransaction(numeroUnoUIN, remainingBonus, `NUMERO UNO bonus from ${fromUIN}`, transaction.id);
    }
    
    // If NUMERO UNO is also in the upline chain, give additional bonus
    if (uplineChain.includes(numeroUnoUIN)) {
      const numeroUnoPurse = this.getPurse(numeroUnoUIN) || this.createPurse(numeroUnoUIN);
      numeroUnoPurse.balance += bonusPerUpline;
      numeroUnoPurse.totalEarnings += bonusPerUpline;
      numeroUnoPurse.mlmBonusEarnings += bonusPerUpline;
      
      // Find the existing NUMERO UNO bonus and add to it
      const existingBonus = mlmBonuses.find(b => b.recipientUIN === numeroUnoUIN);
      if (existingBonus) {
        existingBonus.amount += bonusPerUpline;
      } else {
        mlmBonuses.push({
          recipientUIN: numeroUnoUIN,
          amount: bonusPerUpline,
          level: uplineChain.indexOf(numeroUnoUIN) + 1
        });
      }
      
      this.createBonusTransaction(numeroUnoUIN, bonusPerUpline, `MLM Upline bonus from ${fromUIN}`, transaction.id);
    }
    
    transaction.mlmBonuses = mlmBonuses;
    this.transactions.set(transactionId, transaction);
    
    return transaction;
  }

  private createBonusTransaction(recipientUIN: string, amount: number, description: string, parentTransactionId: string): void {
    const bonusTransactionId = `BONUS_${this.transactionCounter++}_${Date.now()}`;
    const bonusTransaction: QUIDTransaction = {
      id: bonusTransactionId,
      fromUIN: 'SYSTEM',
      toUIN: recipientUIN,
      amount: this.convertFromQUID(amount, 'USD'), // Convert back to display currency
      currency: 'USD',
      quidAmount: amount,
      type: 'mlm_commission',
      description,
      timestamp: new Date().toISOString(),
      status: 'completed',
      transactionFee: 0,
      metadata: {
        parentTransactionId,
        isMlmBonus: true
      }
    };
    
    this.transactions.set(bonusTransactionId, bonusTransaction);
  }

  public deposit(uin: string, amount: number, currency: string, description: string): QUIDTransaction {
    const purse = this.getPurse(uin) || this.createPurse(uin, currency);
    const quidAmount = this.convertToQUID(amount, currency);
    
    const transactionId = `DEP_${this.transactionCounter++}_${Date.now()}`;
    const transaction: QUIDTransaction = {
      id: transactionId,
      fromUIN: 'EXTERNAL',
      toUIN: uin,
      amount,
      currency,
      quidAmount,
      type: 'deposit',
      description,
      timestamp: new Date().toISOString(),
      status: 'completed',
      transactionFee: 0
    };
    
    purse.balance += quidAmount;
    purse.totalEarnings += quidAmount;
    purse.lastTransactionDate = transaction.timestamp;
    
    this.transactions.set(transactionId, transaction);
    return transaction;
  }

  public createEscrowTransaction(
    fromUIN: string,
    toUIN: string,
    amount: number,
    description: string,
    escrowId?: string
  ): QUIDTransaction {
    
    const fromPurse = this.getPurse(fromUIN) || this.createPurse(fromUIN);
    const quidAmount = this.convertToQUID(amount, 'USD');
    const transactionFee = quidAmount * this.TRANSACTION_FEE_RATE;
    const totalDeduction = quidAmount + transactionFee;
    
    if (fromPurse.balance < totalDeduction) {
      throw new Error('Insufficient balance for escrow');
    }
    
    const finalEscrowId = escrowId || `ESC_${this.escrowCounter++}_${Date.now()}`;
    const transactionId = `TXN_${this.transactionCounter++}_${Date.now()}`;
    
    const transaction: QUIDTransaction = {
      id: transactionId,
      fromUIN,
      toUIN,
      amount,
      currency: 'USD',
      quidAmount,
      type: 'job_payment',
      description,
      timestamp: new Date().toISOString(),
      status: 'escrow',
      transactionFee,
      escrowId: finalEscrowId
    };
    
    // Deduct from sender and freeze amount
    fromPurse.balance -= totalDeduction;
    fromPurse.frozenAmount += quidAmount;
    fromPurse.totalSpent += quidAmount;
    
    // Create escrow record
    const escrowTransaction: EscrowTransaction = {
      id: finalEscrowId,
      fromUIN,
      toUIN,
      amount: quidAmount,
      description,
      createdAt: transaction.timestamp,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
      status: 'active',
      releaseConditions: ['job_completion', 'mutual_agreement']
    };
    
    this.escrowTransactions.set(finalEscrowId, escrowTransaction);
    this.transactions.set(transactionId, transaction);
    
    return transaction;
  }

  public releaseEscrow(escrowId: string, uplineChain: string[] = []): QUIDTransaction | null {
    const escrow = this.escrowTransactions.get(escrowId);
    if (!escrow || escrow.status !== 'active') {
      return null;
    }
    
    const originalTransaction = Array.from(this.transactions.values())
      .find(t => t.escrowId === escrowId);
    
    if (!originalTransaction) {
      return null;
    }
    
    // Update escrow status
    escrow.status = 'released';
    
    // Get recipient purse
    const toPurse = this.getPurse(escrow.toUIN) || this.createPurse(escrow.toUIN);
    const fromPurse = this.getPurse(escrow.fromUIN)!;
    
    // Calculate MLM bonuses
    const totalMLMBonus = escrow.amount * this.MLM_BONUS_RATE;
    const bonusPerUpline = escrow.amount * this.UPLINE_BONUS_RATE;
    
    // Release payment minus MLM bonuses
    const netAmount = escrow.amount - totalMLMBonus;
    toPurse.balance += netAmount;
    toPurse.totalEarnings += netAmount;
    toPurse.lastTransactionDate = new Date().toISOString();
    
    // Unfreeze amount from sender
    fromPurse.frozenAmount -= escrow.amount;
    
    // Distribute MLM bonuses (same logic as processPayment)
    const mlmBonuses: Array<{ recipientUIN: string; amount: number; level: number }> = [];
    let totalBonusDistributed = 0;
    
    for (let i = 0; i < Math.min(4, uplineChain.length); i++) {
      const uplineUIN = uplineChain[i];
      const uplinePurse = this.getPurse(uplineUIN) || this.createPurse(uplineUIN);
      
      uplinePurse.balance += bonusPerUpline;
      uplinePurse.totalEarnings += bonusPerUpline;
      uplinePurse.mlmBonusEarnings += bonusPerUpline;
      uplinePurse.lastTransactionDate = toPurse.lastTransactionDate;
      
      mlmBonuses.push({
        recipientUIN: uplineUIN,
        amount: bonusPerUpline,
        level: i + 1
      });
      
      totalBonusDistributed += bonusPerUpline;
      this.createBonusTransaction(uplineUIN, bonusPerUpline, `MLM Level ${i + 1} bonus from escrow release`, originalTransaction.id);
    }
    
    // Remaining bonus to NUMERO UNO
    const numeroUnoUIN = '1A1';
    const remainingBonus = totalMLMBonus - totalBonusDistributed;
    
    if (remainingBonus > 0) {
      const numeroUnoPurse = this.getPurse(numeroUnoUIN) || this.createPurse(numeroUnoUIN);
      numeroUnoPurse.balance += remainingBonus;
      numeroUnoPurse.totalEarnings += remainingBonus;
      numeroUnoPurse.mlmBonusEarnings += remainingBonus;
      numeroUnoPurse.lastTransactionDate = toPurse.lastTransactionDate;
      
      mlmBonuses.push({
        recipientUIN: numeroUnoUIN,
        amount: remainingBonus,
        level: 0
      });
      
      this.createBonusTransaction(numeroUnoUIN, remainingBonus, `NUMERO UNO bonus from escrow release`, originalTransaction.id);
    }
    
    // Update original transaction
    originalTransaction.status = 'completed';
    originalTransaction.mlmBonuses = mlmBonuses;
    
    return originalTransaction;
  }

  public getTransactionHistory(uin: string, limit: number = 50): QUIDTransaction[] {
    return Array.from(this.transactions.values())
      .filter(t => t.fromUIN === uin || t.toUIN === uin)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  public getAllTransactions(): QUIDTransaction[] {
    return Array.from(this.transactions.values());
  }

  public getAllPurses(): QUIDPurse[] {
    return Array.from(this.purses.values());
  }

  public getExchangeRates(): Map<string, number> {
    return new Map(this.exchangeRates);
  }

  public updateExchangeRate(currency: string, rate: number): void {
    this.exchangeRates.set(currency.toUpperCase(), rate);
  }

  public getTransactionById(transactionId: string): QUIDTransaction | undefined {
    return this.transactions.get(transactionId);
  }

  public getEscrowById(escrowId: string): EscrowTransaction | undefined {
    return this.escrowTransactions.get(escrowId);
  }

  public getTotalSystemBalance(): number {
    return Array.from(this.purses.values())
      .reduce((total, purse) => total + purse.balance, 0);
  }

  public getSystemStats(): {
    totalPurses: number;
    totalTransactions: number;
    totalBalance: number;
    totalMLMBonuses: number;
    activeEscrows: number;
  } {
    const totalMLMBonuses = Array.from(this.purses.values())
      .reduce((total, purse) => total + purse.mlmBonusEarnings, 0);
    
    const activeEscrows = Array.from(this.escrowTransactions.values())
      .filter(e => e.status === 'active').length;
    
    return {
      totalPurses: this.purses.size,
      totalTransactions: this.transactions.size,
      totalBalance: this.getTotalSystemBalance(),
      totalMLMBonuses,
      activeEscrows
    };
  }
}

export const quidSystem = new QUIDSystem();
export default quidSystem;