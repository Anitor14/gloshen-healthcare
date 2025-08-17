import { supabase } from '../config/supabase';
import { mlmService } from './mlmService';
import { uinSystem } from '../systems/uinSystem';
import { quidSystem } from '../systems/quidSystem';
import type { MLMUserRegistrationRequest } from '../agents/mlmAgent';

export interface VerificationData {
  userId: string;
  email: string;
  phoneNumber: string;
  firstName: string;
  lastName: string;
  userType: string;
  uplineUIN?: string;
}

export interface VerificationResponse {
  success: boolean;
  error?: string;
  uin?: string;
  purseId?: string;
  mlmRegistered?: boolean;
}

class VerificationService {
  /**
   * Send email verification code
   */
  async sendEmailVerification(email: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email
      });

      if (error) {
        return { success: false, error: error.message };
      }

      return { success: true };
    } catch (error) {
      console.error('Email verification error:', error);
      return { success: false, error: 'Failed to send email verification' };
    }
  }

  /**
   * Send SMS verification code (placeholder - would integrate with SMS service)
   */
  async sendSMSVerification(phoneNumber: string): Promise<{ success: boolean; error?: string; verificationId?: string }> {
    try {
      // TODO: Integrate with SMS service (Twilio, AWS SNS, etc.)
      // For now, we'll simulate SMS verification
      const verificationId = `sms_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Store verification code in database for validation
      const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
      
      const { error } = await supabase
        .from('sms_verifications')
        .insert({
          phone_number: phoneNumber,
          verification_code: verificationCode,
          verification_id: verificationId,
          expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(), // 10 minutes
          verified: false
        });

      if (error) {
        console.error('SMS verification storage error:', error);
        return { success: false, error: 'Failed to initiate SMS verification' };
      }

      // In production, send SMS here
      console.log(`SMS Verification Code for ${phoneNumber}: ${verificationCode}`);
      
      return { success: true, verificationId };
    } catch (error) {
      console.error('SMS verification error:', error);
      return { success: false, error: 'Failed to send SMS verification' };
    }
  }

  /**
   * Verify SMS code
   */
  async verifySMSCode(verificationId: string, code: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { data, error } = await supabase
        .from('sms_verifications')
        .select('*')
        .eq('verification_id', verificationId)
        .eq('verification_code', code)
        .eq('verified', false)
        .gt('expires_at', new Date().toISOString())
        .single();

      if (error || !data) {
        return { success: false, error: 'Invalid or expired verification code' };
      }

      // Mark as verified
      const { error: updateError } = await supabase
        .from('sms_verifications')
        .update({ verified: true })
        .eq('verification_id', verificationId);

      if (updateError) {
        console.error('SMS verification update error:', updateError);
        return { success: false, error: 'Failed to verify code' };
      }

      return { success: true };
    } catch (error) {
      console.error('SMS code verification error:', error);
      return { success: false, error: 'Failed to verify SMS code' };
    }
  }

  /**
   * Check if user has verified both email and phone
   */
  async isUserFullyVerified(userId: string): Promise<{ verified: boolean; emailVerified: boolean; phoneVerified: boolean }> {
    try {
      // Check email verification status from Supabase auth
      const { data: user, error: userError } = await supabase.auth.getUser();
      const emailVerified = user?.user?.email_confirmed_at !== null;

      // Check phone verification from our custom table
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('phone_verified')
        .eq('id', userId)
        .single();

      const phoneVerified = profile?.phone_verified || false;

      return {
        verified: emailVerified && phoneVerified,
        emailVerified,
        phoneVerified
      };
    } catch (error) {
      console.error('Verification status check error:', error);
      return { verified: false, emailVerified: false, phoneVerified: false };
    }
  }

  /**
   * Complete MLM registration after verification
   * This adds the non-professional user to the MLM tree after they verify email and phone
   */
  async completeMLMRegistrationAfterVerification(data: VerificationData): Promise<VerificationResponse> {
    try {
      // Check if user is already in MLM system
      const { data: profile } = await supabase
        .from('profiles')
        .select('uin, mlm_registered')
        .eq('id', data.userId)
        .single();

      if (profile?.mlm_registered) {
        return {
          success: true,
          uin: profile.uin,
          mlmRegistered: true
        };
      }

      // Create MLM user registration request
      const mlmRequest: MLMUserRegistrationRequest = {
        email: data.email,
        phoneNumber: data.phoneNumber,
        firstName: data.firstName,
        lastName: data.lastName,
        uplineUIN: data.uplineUIN
      };

      // Register user in MLM system
      const mlmResult = await mlmService.registerUser(mlmRequest);
      if (!mlmResult.success) {
        return { success: false, error: mlmResult.error || 'MLM registration failed' };
      }

      // Create QUID purse
      let purseId: string | undefined;
      if (mlmResult.uin) {
        try {
          const purse = await quidSystem.createPurse(mlmResult.uin, 'USD');
          purseId = purse.id;
        } catch (purseError) {
          console.error('Failed to create QUID purse:', purseError);
          // Don't fail the entire process for purse creation failure
        }
      }

      // Update user profile with MLM information
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          uin: mlmResult.uin,
          mlm_registered: true,
          upline_uin: data.uplineUIN,
          phone_verified: true,
          updated_at: new Date().toISOString()
        })
        .eq('id', data.userId);

      if (updateError) {
        console.error('Profile update error:', updateError);
        return { success: false, error: 'Failed to update user profile' };
      }

      return {
        success: true,
        uin: mlmResult.uin,
        purseId,
        mlmRegistered: true
      };
    } catch (error) {
      console.error('MLM registration completion error:', error);
      return { success: false, error: 'Failed to complete MLM registration' };
    }
  }

  /**
   * Get user verification status and MLM information
   */
  async getUserVerificationStatus(userId: string) {
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('uin, mlm_registered, phone_verified, email, phone_number, first_name, last_name, user_type, upline_uin')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Profile fetch error:', error);
        return null;
      }

      const verificationStatus = await this.isUserFullyVerified(userId);

      return {
        ...profile,
        ...verificationStatus
      };
    } catch (error) {
      console.error('Verification status fetch error:', error);
      return null;
    }
  }
}

export const verificationService = new VerificationService();