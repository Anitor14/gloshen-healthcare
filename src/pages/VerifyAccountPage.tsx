import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { verificationService } from '../services/verificationService';
import PreHeader from '@/components/PreHeader';

interface VerificationState {
  emailVerified: boolean;
  phoneVerified: boolean;
  emailCode: string;
  phoneCode: string;
  phoneNumber: string;
  isLoading: boolean;
  canResendEmail: boolean;
  canResendSMS: boolean;
  emailCountdown: number;
  smsCountdown: number;
}

const VerifyAccountPage = () => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const navigate = useNavigate();
  
  const [state, setState] = useState<VerificationState>({
    emailVerified: false,
    phoneVerified: false,
    emailCode: '',
    phoneCode: '',
    phoneNumber: user?.user_metadata?.phone_number || '',
    isLoading: false,
    canResendEmail: true,
    canResendSMS: true,
    emailCountdown: 0,
    smsCountdown: 0
  });

  // Check if user is already verified
  useEffect(() => {
    if (!user) {
      navigate('/signin');
      return;
    }

    checkVerificationStatus();
  }, [user, navigate]);

  // Countdown timers
  useEffect(() => {
    let emailTimer: NodeJS.Timeout;
    let smsTimer: NodeJS.Timeout;

    if (state.emailCountdown > 0) {
      emailTimer = setTimeout(() => {
        setState(prev => ({ ...prev, emailCountdown: prev.emailCountdown - 1 }));
      }, 1000);
    } else {
      setState(prev => ({ ...prev, canResendEmail: true }));
    }

    if (state.smsCountdown > 0) {
      smsTimer = setTimeout(() => {
        setState(prev => ({ ...prev, smsCountdown: prev.smsCountdown - 1 }));
      }, 1000);
    } else {
      setState(prev => ({ ...prev, canResendSMS: true }));
    }

    return () => {
      clearTimeout(emailTimer);
      clearTimeout(smsTimer);
    };
  }, [state.emailCountdown, state.smsCountdown]);

  const checkVerificationStatus = async () => {
    if (!user) return;

    try {
      const status = await verificationService.getUserVerificationStatus(user.id);
      
      setState(prev => ({
        ...prev,
        emailVerified: user.email_confirmed_at !== null,
        phoneVerified: status.phoneVerified
      }));

      // If both are verified, complete MLM registration
      if (user.email_confirmed_at && status.phoneVerified && !status.mlmRegistered) {
        await completeMLMRegistration();
      }
    } catch (error) {
      console.error('Error checking verification status:', error);
    }
  };

  const sendEmailVerification = async () => {
    if (!user || !state.canResendEmail) return;

    setState(prev => ({ ...prev, isLoading: true }));
    
    try {
      await verificationService.sendEmailVerification(user.email);
      toast.success('Verification email sent! Please check your inbox.');
      
      setState(prev => ({
        ...prev,
        canResendEmail: false,
        emailCountdown: 60
      }));
    } catch (error) {
      toast.error('Failed to send verification email. Please try again.');
    } finally {
      setState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const sendSMSVerification = async () => {
    if (!state.phoneNumber || !state.canResendSMS) return;

    setState(prev => ({ ...prev, isLoading: true }));
    
    try {
      await verificationService.sendSMSVerification(state.phoneNumber);
      toast.success('SMS verification code sent!');
      
      setState(prev => ({
        ...prev,
        canResendSMS: false,
        smsCountdown: 60
      }));
    } catch (error) {
      toast.error('Failed to send SMS verification. Please try again.');
    } finally {
      setState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const verifySMSCode = async () => {
    if (!state.phoneCode || !state.phoneNumber) return;

    setState(prev => ({ ...prev, isLoading: true }));
    
    try {
      const result = await verificationService.verifySMSCode(state.phoneNumber, state.phoneCode);
      
      if (result.success) {
        toast.success('Phone number verified successfully!');
        setState(prev => ({ ...prev, phoneVerified: true, phoneCode: '' }));
        
        // Check if both verifications are complete
        if (state.emailVerified) {
          await completeMLMRegistration();
        }
      } else {
        toast.error(result.error || 'Invalid verification code');
      }
    } catch (error) {
      toast.error('Verification failed. Please try again.');
    } finally {
      setState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const completeMLMRegistration = async () => {
    if (!user) return;

    setState(prev => ({ ...prev, isLoading: true }));
    
    try {
      const result = await verificationService.completeMLMRegistration(user.id);
      
      if (result.success) {
        toast.success(`MLM registration completed! Your UNIS (ID) number is: ${result.uin}`);
        
        // Store UIN in session storage
        if (result.uin) {
          sessionStorage.setItem('userUIN', result.uin);
        }
        
        // Redirect to profile completion
        setTimeout(() => {
          navigate('/profile-completion');
        }, 2000);
      } else {
        toast.error(result.error || 'Failed to complete MLM registration');
      }
    } catch (error) {
      toast.error('MLM registration failed. Please contact support.');
    } finally {
      setState(prev => ({ ...prev, isLoading: false }));
    }
  };

  const updatePhoneNumber = (phone: string) => {
    setState(prev => ({ ...prev, phoneNumber: phone }));
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      isDark ? 'bg-gray-900' : 'bg-gradient-to-br from-blue-50 to-indigo-100'
    }`}>
      <PreHeader />
      
      <div className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl mx-auto"
        >
          <div className={`rounded-lg shadow-xl p-8 ${
            isDark ? 'bg-gray-800 border border-gray-700' : 'bg-white'
          }`}>
            <div className="text-center mb-8">
              <h1 className={`text-3xl font-bold mb-4 ${
                isDark ? 'text-white' : 'text-gray-900'
              }`}>
                Verify Your Account
              </h1>
              <p className={`text-lg ${
                isDark ? 'text-gray-300' : 'text-gray-600'
              }`}>
                Complete email and phone verification to join the MLM system
              </p>
            </div>

            {/* Email Verification Section */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className={`text-xl font-semibold ${
                  isDark ? 'text-white' : 'text-gray-900'
                }`}>
                  Email Verification
                </h2>
                {state.emailVerified ? (
                  <span className="text-green-500 font-medium">✓ Verified</span>
                ) : (
                  <span className="text-yellow-500 font-medium">Pending</span>
                )}
              </div>
              
              {!state.emailVerified && (
                <div className="space-y-4">
                  <p className={`text-sm ${
                    isDark ? 'text-gray-400' : 'text-gray-600'
                  }`}>
                    Please check your email ({user?.email}) and click the verification link.
                  </p>
                  
                  <button
                    onClick={sendEmailVerification}
                    disabled={!state.canResendEmail || state.isLoading}
                    className={`px-4 py-2 rounded-md font-medium transition-colors ${
                      state.canResendEmail && !state.isLoading
                        ? 'bg-blue-600 hover:bg-blue-700 text-white'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {state.canResendEmail ? 'Resend Email' : `Resend in ${state.emailCountdown}s`}
                  </button>
                </div>
              )}
            </div>

            {/* Phone Verification Section */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className={`text-xl font-semibold ${
                  isDark ? 'text-white' : 'text-gray-900'
                }`}>
                  Phone Verification
                </h2>
                {state.phoneVerified ? (
                  <span className="text-green-500 font-medium">✓ Verified</span>
                ) : (
                  <span className="text-yellow-500 font-medium">Pending</span>
                )}
              </div>
              
              {!state.phoneVerified && (
                <div className="space-y-4">
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      isDark ? 'text-gray-200' : 'text-gray-700'
                    }`}>
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={state.phoneNumber}
                      onChange={(e) => updatePhoneNumber(e.target.value)}
                      className={`w-full px-3 py-2 border rounded-md ${
                        isDark 
                          ? 'bg-gray-700 border-gray-600 text-white' 
                          : 'bg-white border-gray-300 text-gray-900'
                      }`}
                      placeholder="Enter your phone number"
                    />
                  </div>
                  
                  <button
                    onClick={sendSMSVerification}
                    disabled={!state.phoneNumber || !state.canResendSMS || state.isLoading}
                    className={`px-4 py-2 rounded-md font-medium transition-colors ${
                      state.phoneNumber && state.canResendSMS && !state.isLoading
                        ? 'bg-green-600 hover:bg-green-700 text-white'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {state.canResendSMS ? 'Send SMS Code' : `Resend in ${state.smsCountdown}s`}
                  </button>
                  
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${
                      isDark ? 'text-gray-200' : 'text-gray-700'
                    }`}>
                      Verification Code
                    </label>
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        value={state.phoneCode}
                        onChange={(e) => setState(prev => ({ ...prev, phoneCode: e.target.value }))}
                        className={`flex-1 px-3 py-2 border rounded-md ${
                          isDark 
                            ? 'bg-gray-700 border-gray-600 text-white' 
                            : 'bg-white border-gray-300 text-gray-900'
                        }`}
                        placeholder="Enter 6-digit code"
                        maxLength={6}
                      />
                      <button
                        onClick={verifySMSCode}
                        disabled={!state.phoneCode || state.isLoading}
                        className={`px-4 py-2 rounded-md font-medium transition-colors ${
                          state.phoneCode && !state.isLoading
                            ? 'bg-blue-600 hover:bg-blue-700 text-white'
                            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        }`}
                      >
                        Verify
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Progress Indicator */}
            <div className="mb-8">
              <div className={`text-center p-4 rounded-lg ${
                isDark ? 'bg-gray-700' : 'bg-gray-50'
              }`}>
                <p className={`text-sm font-medium mb-2 ${
                  isDark ? 'text-gray-200' : 'text-gray-700'
                }`}>
                  Verification Progress
                </p>
                <div className="flex justify-center space-x-4">
                  <div className={`flex items-center space-x-2 ${
                    state.emailVerified ? 'text-green-500' : 'text-gray-400'
                  }`}>
                    <span>{state.emailVerified ? '✓' : '○'}</span>
                    <span>Email</span>
                  </div>
                  <div className={`flex items-center space-x-2 ${
                    state.phoneVerified ? 'text-green-500' : 'text-gray-400'
                  }`}>
                    <span>{state.phoneVerified ? '✓' : '○'}</span>
                    <span>Phone</span>
                  </div>
                </div>
                
                {state.emailVerified && state.phoneVerified && (
                  <p className="text-green-500 font-medium mt-2">
                    All verifications complete! Proceeding to MLM registration...
                  </p>
                )}
              </div>
            </div>

            {/* Navigation */}
            <div className="text-center">
              <button
                onClick={() => navigate('/signin')}
                className={`text-sm underline ${
                  isDark ? 'text-blue-400 hover:text-blue-300' : 'text-blue-600 hover:text-blue-800'
                }`}
              >
                Back to Sign In
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default VerifyAccountPage;