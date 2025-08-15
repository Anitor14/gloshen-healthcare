/**
 * Security Implementation - ISO 27001/CCIE/DevNet Best Practices
 * Comprehensive security framework for the fertility simulator
 */

import React from 'react';
import * as CryptoJS from 'crypto-js';

// Security Configuration
interface SecurityConfig {
  maxLoginAttempts: number;
  lockoutDuration: number; // in minutes
  sessionTimeout: number; // in minutes
  passwordMinLength: number;
  requireSpecialChars: boolean;
  enableMFA: boolean;
  maxFileUploadSize: number; // in bytes
  allowedFileTypes: string[];
  encryptionKey: string;
  jwtSecret: string;
  rateLimitWindow: number; // in minutes
  rateLimitMaxRequests: number;
}

const SECURITY_CONFIG: SecurityConfig = {
  maxLoginAttempts: 5,
  lockoutDuration: 30,
  sessionTimeout: 60,
  passwordMinLength: 8,
  requireSpecialChars: true,
  enableMFA: false, // Can be enabled for production
  maxFileUploadSize: 5 * 1024 * 1024, // 5MB
  allowedFileTypes: ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'],
  encryptionKey: process.env.ENCRYPTION_KEY || 'default-key-change-in-production',
  jwtSecret: process.env.JWT_SECRET || 'jwt-secret-change-in-production',
  rateLimitWindow: 15,
  rateLimitMaxRequests: 100
};

// Input Validation
export class InputValidator {
  // Sanitize HTML input to prevent XSS
  static sanitizeHTML(input: string): string {
    const entityMap: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
      '/': '&#x2F;',
      '`': '&#x60;',
      '=': '&#x3D;'
    };

    const regex = new RegExp('[&<>"'`=/]', 'g');
    return String(input).replace(regex, (s) => entityMap[s]);
  }

  // Validate email format
  static validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const sanitizedEmail = this.sanitizeHTML(email);
    return emailRegex.test(sanitizedEmail) && sanitizedEmail.length <= 254;
  }

  // Validate password strength
  static validatePassword(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (password.length < SECURITY_CONFIG.passwordMinLength) {
      errors.push(`Password must be at least ${SECURITY_CONFIG.passwordMinLength} characters long`);
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (SECURITY_CONFIG.requireSpecialChars && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    // Check for common weak passwords
    const commonPasswords = [
      'password', '123456', 'password123', 'admin', 'qwerty',
      'letmein', 'welcome', 'monkey', '1234567890'
    ];
    
    if (commonPasswords.includes(password.toLowerCase())) {
      errors.push('Password is too common and easily guessable');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Validate and sanitize user input
  static validateUserInput(input: string, maxLength: number = 255): { isValid: boolean; sanitized: string; errors: string[] } {
    const errors: string[] = [];
    let sanitized = this.sanitizeHTML(input.trim());

    if (sanitized.length === 0) {
      errors.push('Input cannot be empty');
    }

    if (sanitized.length > maxLength) {
      errors.push(`Input cannot exceed ${maxLength} characters`);
      sanitized = sanitized.substring(0, maxLength);
    }

    // Check for SQL injection patterns
    const sqlPatterns = [
      /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/i,
      /(--|\/\*|\*\/|;|'|"|`)/,
      /(\bOR\b|\bAND\b).*[=<>]/i
    ];

    for (const pattern of sqlPatterns) {
      if (pattern.test(sanitized)) {
        errors.push('Input contains potentially harmful content');
        break;
      }
    }

    return {
      isValid: errors.length === 0,
      sanitized,
      errors
    };
  }

  // Validate file upload
  static validateFileUpload(file: File): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (file.size > SECURITY_CONFIG.maxFileUploadSize) {
      errors.push(`File size cannot exceed ${SECURITY_CONFIG.maxFileUploadSize / (1024 * 1024)}MB`);
    }

    if (!SECURITY_CONFIG.allowedFileTypes.includes(file.type)) {
      errors.push('File type not allowed');
    }

    // Check file name for malicious patterns
    const maliciousPatterns = [
      /\.(exe|bat|cmd|scr|pif|com|jar|vbs|js|php|asp|jsp)$/i,
      /[<>:"|?*]/,
      /^\./
    ];

    for (const pattern of maliciousPatterns) {
      if (pattern.test(file.name)) {
        errors.push('File name contains invalid characters or extension');
        break;
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

// Rate Limiting
export class RateLimiter {
  private requests: Map<string, { count: number; windowStart: number }> = new Map();
  private blockedIPs: Set<string> = new Set();

  public isRateLimited(identifier: string): boolean {
    if (this.blockedIPs.has(identifier)) {
      return true;
    }

    const now = Date.now();
    const windowStart = now - (SECURITY_CONFIG.rateLimitWindow * 60 * 1000);
    
    const record = this.requests.get(identifier);
    
    if (!record || record.windowStart < windowStart) {
      // New window or no previous record
      this.requests.set(identifier, { count: 1, windowStart: now });
      return false;
    }

    if (record.count >= SECURITY_CONFIG.rateLimitMaxRequests) {
      // Rate limit exceeded
      this.blockIP(identifier, 60); // Block for 1 hour
      return true;
    }

    // Increment counter
    record.count++;
    return false;
  }

  public blockIP(ip: string, durationMinutes: number): void {
    this.blockedIPs.add(ip);
    setTimeout(() => {
      this.blockedIPs.delete(ip);
    }, durationMinutes * 60 * 1000);
  }

  public clearOldRecords(): void {
    const now = Date.now();
    const windowStart = now - (SECURITY_CONFIG.rateLimitWindow * 60 * 1000);
    
    for (const [key, record] of this.requests.entries()) {
      if (record.windowStart < windowStart) {
        this.requests.delete(key);
      }
    }
  }
}

// Authentication and Session Management
export class AuthenticationManager {
  private loginAttempts: Map<string, { count: number; lastAttempt: number }> = new Map();
  private activeSessions: Map<string, { userId: string; createdAt: number; lastActivity: number }> = new Map();

  public async authenticateUser(email: string, password: string): Promise<{ success: boolean; token?: string; error?: string }> {
    // Check if account is locked
    if (this.isAccountLocked(email)) {
      return { success: false, error: 'Account is temporarily locked due to multiple failed login attempts' };
    }

    // Validate input
    if (!InputValidator.validateEmail(email)) {
      this.recordFailedAttempt(email);
      return { success: false, error: 'Invalid email format' };
    }

    // In production, verify against database with hashed password
    const isValidCredentials = await this.verifyCredentials(email, password);
    
    if (!isValidCredentials) {
      this.recordFailedAttempt(email);
      return { success: false, error: 'Invalid credentials' };
    }

    // Clear failed attempts on successful login
    this.loginAttempts.delete(email);

    // Generate secure session token
    const token = this.generateSessionToken(email);
    this.createSession(token, email);

    return { success: true, token };
  }

  private async verifyCredentials(email: string, password: string): Promise<boolean> {
    // This would typically verify against a database
    // For demo purposes, we'll use a simple check
    // In production, use bcrypt or similar for password hashing
    
    const users = new Map([
      ['demo@example.com', await this.hashPassword('SecurePass123!')]
    ]);

    const storedHash = users.get(email);
    if (!storedHash) return false;

    return await this.verifyPassword(password, storedHash);
  }

  private async hashPassword(password: string): Promise<string> {
    // In production, use bcrypt
    // This is a simplified version for demo
    return CryptoJS.SHA256(password + 'salt').toString();
  }

  private async verifyPassword(password: string, hash: string): Promise<boolean> {
    const passwordHash = await this.hashPassword(password);
    return passwordHash === hash;
  }

  private recordFailedAttempt(email: string): void {
    const attempt = this.loginAttempts.get(email) || { count: 0, lastAttempt: 0 };
    attempt.count++;
    attempt.lastAttempt = Date.now();
    this.loginAttempts.set(email, attempt);
  }

  private isAccountLocked(email: string): boolean {
    const attempt = this.loginAttempts.get(email);
    if (!attempt || attempt.count < SECURITY_CONFIG.maxLoginAttempts) {
      return false;
    }

    const lockoutExpiry = attempt.lastAttempt + (SECURITY_CONFIG.lockoutDuration * 60 * 1000);
    return Date.now() < lockoutExpiry;
  }

  private generateSessionToken(userId: string): string {
    const timestamp = Date.now();
    const randomBytes = CryptoJS.lib.WordArray.random(32);
    const payload = {
      userId,
      timestamp,
      random: randomBytes.toString()
    };

    return CryptoJS.AES.encrypt(JSON.stringify(payload), SECURITY_CONFIG.encryptionKey).toString();
  }

  private createSession(token: string, userId: string): void {
    this.activeSessions.set(token, {
      userId,
      createdAt: Date.now(),
      lastActivity: Date.now()
    });
  }

  public validateSession(token: string): { isValid: boolean; userId?: string } {
    const session = this.activeSessions.get(token);
    if (!session) {
      return { isValid: false };
    }

    const now = Date.now();
    const sessionAge = now - session.createdAt;
    const inactivityTime = now - session.lastActivity;

    // Check session timeout
    if (sessionAge > SECURITY_CONFIG.sessionTimeout * 60 * 1000 ||
        inactivityTime > SECURITY_CONFIG.sessionTimeout * 60 * 1000) {
      this.activeSessions.delete(token);
      return { isValid: false };
    }

    // Update last activity
    session.lastActivity = now;
    return { isValid: true, userId: session.userId };
  }

  public logout(token: string): void {
    this.activeSessions.delete(token);
  }

  public cleanupExpiredSessions(): void {
    const now = Date.now();
    const maxAge = SECURITY_CONFIG.sessionTimeout * 60 * 1000;

    for (const [token, session] of this.activeSessions.entries()) {
      if (now - session.lastActivity > maxAge) {
        this.activeSessions.delete(token);
      }
    }
  }
}

// Data Encryption
export class DataEncryption {
  public static encrypt(data: string): string {
    return CryptoJS.AES.encrypt(data, SECURITY_CONFIG.encryptionKey).toString();
  }

  public static decrypt(encryptedData: string): string {
    const bytes = CryptoJS.AES.decrypt(encryptedData, SECURITY_CONFIG.encryptionKey);
    return bytes.toString(CryptoJS.enc.Utf8);
  }

  // Hash sensitive data (one-way)
  public static hash(data: string): string {
    return CryptoJS.SHA256(data + 'salt').toString();
  }

  // Generate secure random token
  public static generateToken(length: number = 32): string {
    return CryptoJS.lib.WordArray.random(length).toString();
  }
}

// Content Security Policy
export class CSPManager {
  public static generateCSPHeader(): string {
    return [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: https:",
      "media-src 'self'",
      "connect-src 'self' wss: ws:",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "object-src 'none'"
    ].join('; ');
  }

  public static getSecurityHeaders(): Record<string, string> {
    return {
      'Content-Security-Policy': this.generateCSPHeader(),
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'X-XSS-Protection': '1; mode=block',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()'
    };
  }
}

// Audit Logging
export class AuditLogger {
  private logs: Array<{
    timestamp: number;
    level: 'INFO' | 'WARN' | 'ERROR' | 'SECURITY';
    event: string;
    userId?: string;
    ip?: string;
    details: Record<string, unknown>;
  }> = [];

  public log(level: 'INFO' | 'WARN' | 'ERROR' | 'SECURITY', event: string, details: Record<string, unknown> = {}, userId?: string, ip?: string): void {
    const logEntry = {
      timestamp: Date.now(),
      level,
      event,
      userId,
      ip,
      details
    };

    this.logs.push(logEntry);
    console.log(`[${level}] ${event}:`, logEntry);

    // In production, send to centralized logging service
    this.sendToLogService(logEntry);
  }

  private sendToLogService(logEntry: Record<string, unknown>): void {
    // Implementation would send to logging service like ELK stack
    // For now, just store locally
    if (typeof window !== 'undefined' && window.localStorage) {
      const existingLogs = JSON.parse(localStorage.getItem('auditLogs') || '[]');
      existingLogs.push(logEntry);
      
      // Keep only last 1000 logs
      if (existingLogs.length > 1000) {
        existingLogs.splice(0, existingLogs.length - 1000);
      }
      
      localStorage.setItem('auditLogs', JSON.stringify(existingLogs));
    }
  }

  public getLogs(startTime?: number, endTime?: number): Array<Record<string, unknown>> {
    let filteredLogs = [...this.logs];

    if (startTime) {
      filteredLogs = filteredLogs.filter(log => log.timestamp >= startTime);
    }

    if (endTime) {
      filteredLogs = filteredLogs.filter(log => log.timestamp <= endTime);
    }

    return filteredLogs;
  }

  public getSecurityEvents(): Array<Record<string, unknown>> {
    return this.logs.filter(log => log.level === 'SECURITY');
  }
}

// Security Middleware for React Components
export function withSecurity<P extends Record<string, unknown>>(
  WrappedComponent: React.ComponentType<P>
): React.ComponentType<P> {
  return function SecurityWrapper(props: P) {
    React.useEffect(() => {
      // Add security headers
      const headers = CSPManager.getSecurityHeaders();
      Object.entries(headers).forEach(([key, value]) => {
        const meta = document.createElement('meta');
        meta.httpEquiv = key;
        meta.content = value;
        document.head.appendChild(meta);
      });

      // Disable right-click context menu (optional)
      const handleContextMenu = (e: MouseEvent) => {
        if (process.env.NODE_ENV === 'production') {
          e.preventDefault();
        }
      };

      // Disable developer tools (optional for high-security environments)
      const handleKeyDown = (e: KeyboardEvent) => {
        if (process.env.NODE_ENV === 'production') {
          if (e.key === 'F12' || 
              (e.ctrlKey && e.shiftKey && e.key === 'I') ||
              (e.ctrlKey && e.shiftKey && e.key === 'C') ||
              (e.ctrlKey && e.key === 'U')) {
            e.preventDefault();
          }
        }
      };

      document.addEventListener('contextmenu', handleContextMenu);
      document.addEventListener('keydown', handleKeyDown);

      return () => {
        document.removeEventListener('contextmenu', handleContextMenu);
        document.removeEventListener('keydown', handleKeyDown);
      };
    }, []);

    return React.createElement(WrappedComponent, props);
  };
}

// Singleton instances
export const rateLimiter = new RateLimiter();
export const authManager = new AuthenticationManager();
export const auditLogger = new AuditLogger();

// Clean up intervals
setInterval(() => {
  rateLimiter.clearOldRecords();
  authManager.cleanupExpiredSessions();
}, 5 * 60 * 1000); // Every 5 minutes

// React Hook for Security
export function useSecurity() {
  const [isAuthenticated, setIsAuthenticated] = React.useState(false);
  const [userSession, setUserSession] = React.useState<{ userId: string; token: string } | null>(null);

  React.useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      const session = authManager.validateSession(token);
      if (session.isValid && session.userId) {
        setIsAuthenticated(true);
        setUserSession({ userId: session.userId, token });
      } else {
        localStorage.removeItem('authToken');
      }
    }
  }, []);

  const login = async (email: string, password: string) => {
    const result = await authManager.authenticateUser(email, password);
    if (result.success && result.token) {
      localStorage.setItem('authToken', result.token);
      setIsAuthenticated(true);
      setUserSession({ userId: email, token: result.token });
      auditLogger.log('INFO', 'User login successful', { email });
    } else {
      auditLogger.log('SECURITY', 'Login attempt failed', { email, error: result.error });
    }
    return result;
  };

  const logout = () => {
    if (userSession) {
      authManager.logout(userSession.token);
      localStorage.removeItem('authToken');
      setIsAuthenticated(false);
      setUserSession(null);
      auditLogger.log('INFO', 'User logout', { userId: userSession.userId });
    }
  };

  return {
    isAuthenticated,
    userSession,
    login,
    logout,
    validateInput: InputValidator.validateUserInput,
    validateEmail: InputValidator.validateEmail,
    validatePassword: InputValidator.validatePassword,
    validateFile: InputValidator.validateFileUpload,
    sanitizeHTML: InputValidator.sanitizeHTML,
    encrypt: DataEncryption.encrypt,
    decrypt: DataEncryption.decrypt,
    generateToken: DataEncryption.generateToken
  };
}
