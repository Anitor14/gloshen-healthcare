import React, { createContext, useState, useEffect, useContext } from 'react';
import { UserRole } from '../lib/unis';

interface User {
  id: string;
  email: string;
  user_metadata?: {
    user_type?: UserRole;
    full_name?: string;
    first_name?: string;
    last_name?: string;
    phone_number?: string;
    affiliate_link?: string;
    upline_uin?: string;
    setup_2fa?: boolean;
    registration_date?: string;
  };
}

interface SignUpData {
  email: string;
  password: string;
  fullName: string;
  firstName: string;
  lastName: string;
  userType: UserRole;
  PhoneNumber: string;
  setup2FA: boolean;
  affiliateLink?: string;
  uplineUIN?: string;
  profession: string;
  institution: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signUp: (data: SignUpData) => Promise<{ user: User | null; error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ user: User | null; error: Error | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    // Check for existing session on mount
    const checkSession = async () => {
      try {
        const savedUser = localStorage.getItem('user');
        if (savedUser) {
          setUser(JSON.parse(savedUser));
        }
      } catch (error) {
        console.error('Error checking session:', error);
      }
    };

    checkSession();
  }, []);

  const signUp = async (data: SignUpData): Promise<{ user: User | null; error: Error | null }> => {
    setLoading(true);
    try {
      // Simulate API call - replace with actual Supabase integration
      console.log('Signing up with data:', data);
      
      // Mock successful signup
      const newUser: User = {
        id: Math.random().toString(36).substr(2, 9),
        email: data.email,
        user_metadata: {
          user_type: data.userType,
          full_name: data.fullName,
          first_name: data.firstName,
          last_name: data.lastName,
          phone_number: data.PhoneNumber,
          affiliate_link: data.affiliateLink,
          upline_uin: data.uplineUIN,
          setup_2fa: data.setup2FA,
          registration_date: new Date().toISOString()
        }
      };

      // Save to localStorage (replace with actual auth logic)
      localStorage.setItem('user', JSON.stringify(newUser));
      setUser(newUser);
      
      return { user: newUser, error: null };
    } catch (error) {
      console.error('Sign up error:', error);
      return { user: null, error: error as Error };
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, password: string): Promise<{ user: User | null; error: Error | null }> => {
    setLoading(true);
    try {
      // Simulate API call - replace with actual Supabase integration
      console.log('Signing in with email:', email);
      
      // Mock successful signin
      const mockUser: User = {
        id: Math.random().toString(36).substr(2, 9),
        email: email,
        user_metadata: {
          user_type: 'student',
          full_name: 'Mock User',
          first_name: 'Mock',
          last_name: 'User',
        }
      };

      localStorage.setItem('user', JSON.stringify(mockUser));
      setUser(mockUser);
      
      return { user: mockUser, error: null };
    } catch (error) {
      console.error('Sign in error:', error);
      return { user: null, error: error as Error };
    } finally {
      setLoading(false);
    }
  };

  const signOut = async (): Promise<void> => {
    try {
      localStorage.removeItem('user');
      setUser(null);
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const resetPassword = async (email: string): Promise<{ error: Error | null }> => {
    try {
      // Simulate API call - replace with actual Supabase integration
      console.log('Resetting password for email:', email);
      return { error: null };
    } catch (error) {
      console.error('Reset password error:', error);
      return { error: error as Error };
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      signUp, 
      signIn, 
      signOut, 
      resetPassword 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
};

export default AuthProvider;
