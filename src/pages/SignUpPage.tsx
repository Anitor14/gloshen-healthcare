import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserRole } from '../lib/unis';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import PreHeader from '@/components/PreHeader';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

type TabKey = UserRole;

interface SignUpFormData {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  phoneNumber?: string;
  setup2FA?: boolean;
  affiliateLink?: string;
  uplineUIN?: string;
}

const SignUpPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { signUp, loading, user } = useAuth();
  const { isDark } = useTheme();

  const [activeTab, setActiveTab] = useState<TabKey>('student');
  const [formData, setFormData] = useState<SignUpFormData>({
    email: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: '',
    role: 'student',
    phoneNumber: '',
    setup2FA: false,
    affiliateLink: '',
    uplineUIN: ''
  });

  useEffect(() => {
    if (user) {
      const userRole = user.user_metadata?.user_type || 'student';
      navigate(`/dashboard/${userRole}`);
    }
  }, [user, navigate]);

  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const affiliateParam = urlParams.get('affiliate');
    const uinParam = urlParams.get('uin');

    if (affiliateParam && uinParam) {
      setFormData(prev => ({
        ...prev,
        affiliateLink: affiliateParam,
        uplineUIN: uinParam
      }));
    }
  }, [location.search]);

  useEffect(() => {
    const redirectToProfileCompletion = sessionStorage.getItem('redirectToProfileCompletion');
    const roleFromStorage = sessionStorage.getItem('userRole');

    if (redirectToProfileCompletion === 'true' && roleFromStorage) {
      sessionStorage.removeItem('redirectToProfileCompletion');
      sessionStorage.removeItem('userRole');

      navigate('/profile-completion', {
        state: {
          userRole: roleFromStorage as UserRole,
          isNewUser: true,
          completionPercentage: 0
        }
      });
    }
  }, [navigate]);

  const tabs: { key: TabKey; label: string; description: string }[] = [
    {
      key: 'student',
      label: 'Students',
      description: 'Access learning resources and connect with professionals'
    },
    {
      key: 'professional',
      label: 'Professionals',
      description: 'Share your expertise and grow your career'
    },
    {
      key: 'tutor',
      label: 'Tutor/Expert Adviser',
      description: 'Guide and mentor students in their healthcare journey'
    },
    {
      key: 'employer',
      label: 'Employer',
      description: 'Find and hire qualified healthcare professionals'
    },
    {
      key: 'client',
      label: 'Client/Patient',
      description: 'Access community, share feedback, and play games'
    }
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    if (formData.password.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }

    if (formData.role === 'professional' && !formData.uplineUIN) {
      toast.error("Affiliate link (UIN) is required for professionals");
      return;
    }

    if (!formData.phoneNumber) {
      toast.error("Phone number is required for MLM verification");
      return;
    }

    try {
      toast.loading("Creating your account...");

      const { user: newUser, error } = await signUp({
        email: formData.email,
        password: formData.password,
        fullName: `${formData.firstName} ${formData.lastName}`,
        firstName: formData.firstName,
        lastName: formData.lastName,
        userType: formData.role,
        PhoneNumber: formData.phoneNumber,
        setup2FA: formData.setup2FA,
        affiliateLink: formData.affiliateLink,
        uplineUIN: formData.uplineUIN,
        profession: formData.role,
        institution: ''
      });

      toast.dismiss();

      if (error) {
        toast.error(error.message || "Registration failed. Please try again.");
        return;
      }

      if (newUser) {
        toast.success("Account created successfully! Please check your email to verify your account.");

        const profileState = {
          userRole: formData.role,
          isNewUser: true,
          completionPercentage: 0
        };

        sessionStorage.setItem('redirectToProfileCompletion', 'true');
        sessionStorage.setItem('userRole', formData.role);

        setTimeout(() => {
          navigate('/profile-completion', { state: profileState });
        }, 1000);
      }
    } catch (error) {
      toast.dismiss();
      toast.error("Registration failed. Please try again.");
      console.error('Registration error:', error);
    }
  };

  return (
    <>
      <PreHeader />
      <div className={`min-h-screen py-12 px-4 sm:px-6 lg:px-8 transition-colors duration-300 ${
        isDark 
          ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900' 
          : 'bg-gradient-to-br from-white via-gray-50 to-gray-100'
      }`}>
        {/* The rest of the component follows and remains unchanged */}
      </div>
    </>
  );
};

export default SignUpPage;
