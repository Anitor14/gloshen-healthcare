import React, { useState, useEffect, ChangeEvent, FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UserRole } from '../lib/unis';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import PreHeader from '@/components/PreHeader';
import { useAuth } from '../contexts/AuthContext';
import { mlmAuthService, EnhancedMLMSignUpData } from '../services/mlmAuthService';
import { affiliateLinkService } from '../services/affiliateLinkService';
import { uinSystem } from '../services/uinSystem';
import type { UserType, ProfessionType, TutorCategory, EmployerCategory, ClientCategory, StudentLevel } from '../services/uinsSystem';
import { useTheme } from '@/hooks/useTheme';

type TabKey = UserRole;

interface SignUpFormData {
    email: string;
    password: string;
    confirmPassword: string;
    firstName: string;
    lastName: string;
    userType: UserRole;
    phoneNumber: string; // Required for MLM
    setup2FA?: boolean;
    affiliateLink?: string;
    uplineUIN?: string;
    profession?: ProfessionType;
    tutorCategory?: TutorCategory;
    employerCategory?: EmployerCategory;
    clientCategory?: ClientCategory;
    studentLevel?: StudentLevel;
    partialRegistration?: boolean; // Allow partial registration for non-professionals
}

const SignUpPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { signUp, loading, user } = useAuth(); // Added useAuth hook
    const { isDark, theme } = useTheme(); // Added theme context
    const [activeTab, setActiveTab] = useState<TabKey>('student');
    const [formData, setFormData] = useState<SignUpFormData>({
        email: '',
        password: '',
        confirmPassword: '',
        firstName: '',
        lastName: '',
        userType: 'student',
        phoneNumber: '',
        setup2FA: false,
        affiliateLink: '',
        uplineUIN: '',
        profession: 'GN',
        tutorCategory: 'GN',
        employerCategory: 'GN',
        clientCategory: 'GN',
        studentLevel: 'UG',
        partialRegistration: false
    });

    // Redirect if already authenticated
    useEffect(() => {
        if (user) {
            const userRole = user.user_metadata?.user_type || 'student';
            navigate(`/dashboard/${userRole}`);
        }
    }, [user, navigate]);

    // Check URL parameters for affiliate link
    useEffect(() => {
        const urlParams = new URLSearchParams(location.search);
        const affiliateParam = urlParams.get('affiliate');
        const uinParam = urlParams.get('uin');

        if (affiliateParam && uinParam) {
            // Validate affiliate link using the service
            const validation = affiliateLinkService.validateAffiliateLink(affiliateParam, uinParam);
            
            if (validation.valid) {
                setFormData(prev => ({
                    ...prev,
                    affiliateLink: affiliateParam,
                    uplineUIN: validation.uplineUIN || uinParam
                }));
                
                // Show success message
                toast.success(`You're signing up through an affiliate link! Your referrer's UIN: ${validation.uplineUIN}`);
            } else {
                // Show error but don't prevent signup
                toast.error(`Invalid affiliate link: ${validation.error}`);
                console.warn('Invalid affiliate link:', validation.error);
            }
        }
    }, [location.search]);

    // Check if we came from a session that should take us to profile completion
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
            key: 'client' as TabKey,
            label: 'Client/Patient',
            description: 'Access community, share feedback, and play games'
        }
    ];

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();

        // Validate form data
        if (formData.password !== formData.confirmPassword) {
            toast.error("Passwords do not match");
            return;
        }

        if (formData.password.length < 6) {
            toast.error("Password must be at least 6 characters long");
            return;
        }

        // Enhanced validation using UINS system
        
        // Check if at least email or phone is provided (partial registration support)
        if (!formData.email && !formData.phoneNumber) {
            toast.error("At least email or phone number must be provided");
            return;
        }

        // Validate email format if provided
        if (formData.email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(formData.email)) {
                toast.error("Please enter a valid email address");
                return;
            }

            // Check email uniqueness
            if (!uinSystem.isEmailUniqueEnhanced(formData.email)) {
                toast.error("This email address is already registered");
                return;
            }
        }

        // Validate phone number format if provided
        if (formData.phoneNumber) {
            const phoneRegex = /^\+?[1-9]\d{1,14}$/;
            if (!phoneRegex.test(formData.phoneNumber.replace(/[\s-()]/g, ''))) {
                toast.error("Please enter a valid phone number");
                return;
            }

            // Check phone uniqueness
            if (!uinSystem.isPhoneUniqueEnhanced(formData.phoneNumber)) {
                toast.error("This phone number is already registered");
                return;
            }
        }

        // PROFESSIONAL REGISTRATION VALIDATION
        // Professionals MUST provide both email and phone, plus valid upline UIN
        if (formData.userType === 'professional') {
            if (!formData.email || !formData.phoneNumber) {
                toast.error("Professional registration requires both email and phone number");
                return;
            }
            
            if (!formData.uplineUIN || formData.uplineUIN.trim() === '') {
                toast.error("Professional registration requires a valid UNIS (ID) number from a previously registered professional. Please contact an existing professional to get their UIN.");
                return;
            }
        }

        // Determine if this will be a partial or full registration
        const hasFullRegistration = !!(formData.email && formData.phoneNumber);
        
        if (!hasFullRegistration && formData.userType !== 'professional') {
            // Warn about partial registration
            const confirmPartial = window.confirm(
                "You're registering with only " + (formData.email ? "email" : "phone number") + 
                ". This is a partial registration - you won't be assigned a UINS ID or added to the MLM tree until you provide both email and phone number. Continue?"
            );
            
            if (!confirmPartial) {
                return;
            }
            
            formData.partialRegistration = true;
        }

        console.log("Attempting to create account for userType:", formData.userType);

        try {
            toast.loading("Creating your account with MLM integration...");

            // Prepare user data for enhanced registration
            const userData = {
                email: formData.email,
                password: formData.password,
                firstName: formData.firstName,
                lastName: formData.lastName,
                userType: formData.userType as UserType,
                phoneNumber: formData.phoneNumber,
                uplineUIN: formData.uplineUIN || undefined,
                profession: formData.profession,
                tutorCategory: formData.tutorCategory,
                employerCategory: formData.employerCategory,
                clientCategory: formData.clientCategory,
                studentLevel: formData.studentLevel,
                partialRegistration: formData.partialRegistration || false
            };

            // Use enhanced UINS registration
            const { user: newUser, error, uin, purseId } = await uinSystem.registerUserEnhanced(userData);

            toast.dismiss();

            if (error) {
                toast.error(error.message || "Registration failed. Please try again.");
                return;
            }

            if (newUser) {
                const isProfessional = formData.userType === 'professional';
                
                // Store UIN and purseId in session storage for later use (if assigned)
                if (uin) {
                    sessionStorage.setItem('userUIN', uin);
                }
                if (purseId) {
                    sessionStorage.setItem('userPurseId', purseId);
                }
                
                // Track affiliate signup if user came through affiliate link
                if (formData.affiliateLink && formData.uplineUIN && uin) {
                    try {
                        await affiliateLinkService.trackSignup(formData.uplineUIN, uin);
                        console.log('Affiliate signup tracked successfully');
                    } catch (error) {
                        console.error('Failed to track affiliate signup:', error);
                    }
                }

                // Show success message based on registration type
                if (formData.partialRegistration) {
                    toast.success(`🎉 Partial registration completed! You can upgrade to full registration later to get your UINS ID and MLM benefits.`);
                } else if (isProfessional && uin) {
                    toast.success(`Professional registration successful! Your UNIS (ID) number is: ${uin}. Please check your email to verify your account.`);
                } else if (!isProfessional && uin) {
                    toast.success(`Registration successful! Your UNIS (ID) number is: ${uin}. Please check your email to verify your account.`);
                } else {
                    toast.success('Registration successful! Please check your email for verification.');
                }

                // Navigate based on registration type
                if (formData.partialRegistration) {
                    // For partial registration, go to account verification
                    setTimeout(() => {
                        navigate('/verify-account', { 
                            state: { 
                                userType: formData.userType,
                                partialRegistration: true
                            } 
                        });
                    }, 1000);
                } else if (isProfessional && uin) {
                    // Professional user - go to profile completion with MLM info
                    const profileState = {
                        userRole: formData.userType,
                        isNewUser: true,
                        completionPercentage: 0,
                        uin: uin,
                        purseId: purseId,
                        mlmRegistered: true
                    };

                    // Set fallback in session storage with MLM info
                    sessionStorage.setItem('redirectToProfileCompletion', 'true');
                    sessionStorage.setItem('userRole', formData.userType);
                    sessionStorage.setItem('mlmRegistered', 'true');

                    setTimeout(() => {
                        navigate('/profile-completion', { state: profileState });
                    }, 1000);
                } else {
                    // Non-professional user or no UIN assigned - go to verification
                    sessionStorage.setItem('redirectToProfileCompletion', 'true');
                    sessionStorage.setItem('userRole', formData.userType);
                    
                    setTimeout(() => {
                        navigate('/verify-account');
                    }, 1000);
                }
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
                <div className="max-w-4xl mx-auto pt-16">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`rounded-xl shadow-xl p-8 border transition-all duration-300 ${
                            isDark 
                                ? 'bg-gray-800/90 backdrop-blur-sm border-gray-700' 
                                : 'bg-white/80 backdrop-blur-sm border-gray-200'
                        }`}
                    >
                        <h2 className={`text-3xl font-bold text-center mb-8 transition-colors duration-300 ${
                            isDark ? 'text-white' : 'text-gray-900'
                        }`}>
                            Create Your Account
                        </h2>

                        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
                            {tabs.map((tab) => (
                                <button
                                    key={tab.key}
                                    onClick={() => {
                                        setActiveTab(tab.key);
                                        setFormData(prev => ({ ...prev, userType: tab.key }));
                                    }}
                                    className={`group relative p-4 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary ${
                                        activeTab === tab.key
                                            ? `shadow-lg ${isDark ? 'bg-white text-black ring-primary/50' : 'bg-primary text-primary-foreground ring-primary/30'}`
                                            : `transition-colors duration-200 ${
                                                isDark 
                                                    ? 'bg-gray-700 text-gray-200 hover:bg-amber-500 hover:!text-black' 
                                                    : 'bg-gray-100 text-gray-600 hover:bg-black hover:text-white'
                                              }`
                                    }`}
                                    style={{ 
                                        backgroundColor: activeTab === tab.key && isDark ? '#FFFFFF' : undefined,
                                     }}
                                    disabled={loading}
                                >
                                    <h3 className={`text-lg font-semibold mb-1 transition-colors duration-200 ${
                                        activeTab === tab.key 
                                            ? isDark ? 'text-black' : 'text-primary-foreground'
                                            : isDark 
                                                ? 'text-gray-200 group-hover:!text-black' 
                                                : 'text-gray-800 group-hover:text-white'
                                    }`}>{tab.label}</h3>
                                    <p className={`text-sm transition-colors duration-200 ${
                                        activeTab === tab.key 
                                            ? isDark ? 'text-black/80' : 'text-primary-foreground/90'
                                            : isDark 
                                                ? 'text-gray-400 group-hover:!text-black' 
                                                : 'text-gray-600 group-hover:text-gray-300'
                                    }`}>{tab.description}</p>
                                    {activeTab === tab.key && (
                                        <motion.div
                                            layoutId="active-tab"
                                            className="absolute inset-0 bg-primary opacity-10 rounded-lg"
                                            initial={false}
                                            transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                                        />
                                    )}
                                </button>
                            ))}
                        </div>

                        <AnimatePresence mode="wait">
                            <motion.form
                                key={activeTab}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                onSubmit={handleSubmit}
                                className="space-y-6"
                            >
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className={`block text-sm font-medium transition-colors duration-300 ${
                                            isDark ? 'text-gray-200' : 'text-gray-700'
                                        }`}>
                                            First Name
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.firstName}
                                            onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                                            className={`mt-1 block w-full rounded-md border px-3 py-2 shadow-sm transition-all duration-300 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary ${
                                                isDark 
                                                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 hover:bg-gray-600 hover:border-gray-500' 
                                                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500 hover:border-gray-400 hover:shadow-md'
                                            }`}
                                            disabled={loading}
                                        />
                                    </div>
                                    <div>
                                        <label className={`block text-sm font-medium transition-colors duration-300 ${
                                            isDark ? 'text-gray-200' : 'text-gray-700'
                                        }`}>
                                            Last Name
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.lastName}
                                            onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))}
                                            className={`mt-1 block w-full rounded-md border px-3 py-2 shadow-sm transition-all duration-300 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary ${
                                                isDark 
                                                    ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 hover:bg-gray-600 hover:border-gray-500' 
                                                    : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500 hover:border-gray-400 hover:shadow-md'
                                            }`}
                                            disabled={loading}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className={`block text-sm font-medium transition-colors duration-300 ${
                                        isDark ? 'text-gray-200' : 'text-gray-700'
                                    }`}>
                                        Email
                                    </label>
                                    <input
                                        type="email"
                                        required
                                        value={formData.email}
                                        onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                                        className={`mt-1 block w-full rounded-md border px-3 py-2 shadow-sm transition-all duration-300 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary ${
                                            isDark 
                                                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 hover:bg-gray-600 hover:border-gray-500' 
                                                : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500 hover:border-gray-400 hover:shadow-md'
                                        }`}
                                        disabled={loading}
                                    />
                                </div>

                                <div>
                                    <label className={`block text-sm font-medium transition-colors duration-300 ${
                                        isDark ? 'text-gray-200' : 'text-gray-700'
                                    }`}>
                                        Password (minimum 6 characters)
                                    </label>
                                    <input
                                        type="password"
                                        required
                                        minLength={6}
                                        value={formData.password}
                                        onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                                        className={`mt-1 block w-full rounded-md border px-3 py-2 shadow-sm transition-all duration-300 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary ${
                                            isDark 
                                                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 hover:bg-gray-600 hover:border-gray-500' 
                                                : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500 hover:border-gray-400 hover:shadow-md'
                                        }`}
                                        disabled={loading}
                                    />
                                </div>

                                <div>
                                    <label className={`block text-sm font-medium transition-colors duration-300 ${
                                        isDark ? 'text-gray-200' : 'text-gray-700'
                                    }`}>
                                        Confirm Password
                                    </label>
                                    <input
                                        type="password"
                                        required
                                        value={formData.confirmPassword}
                                        onChange={(e) => setFormData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                                        className={`mt-1 block w-full rounded-md border px-3 py-2 shadow-sm transition-all duration-300 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary ${
                                            isDark 
                                                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 hover:bg-gray-600 hover:border-gray-500' 
                                                : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500 hover:border-gray-400 hover:shadow-md'
                                        }`}
                                        disabled={loading}
                                    />
                                </div>

                                <div>
                                    <label className={`block text-sm font-medium transition-colors duration-300 ${
                                        isDark ? 'text-gray-200' : 'text-gray-700'
                                    }`}>
                                        Phone Number {formData.userType === 'professional' ? '(Required)' : '(Optional for partial registration)'}
                                        {formData.userType === 'professional' && <span className="text-red-500 ml-1">*</span>}
                                    </label>
                                    <input
                                        type="tel"
                                        required={formData.userType === 'professional'}
                                        value={formData.phoneNumber}
                                        onChange={(e) => setFormData(prev => ({ ...prev, phoneNumber: e.target.value }))}
                                        className={`mt-1 block w-full rounded-md border px-3 py-2 shadow-sm transition-all duration-300 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary ${
                                            isDark 
                                                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 hover:bg-gray-600 hover:border-gray-500' 
                                                : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500 hover:border-gray-400 hover:shadow-md'
                                        }`}
                                        placeholder="+1234567890"
                                        disabled={loading}
                                    />
                                    <p className={`mt-1 text-xs transition-colors duration-300 ${
                                        isDark ? 'text-gray-400' : 'text-gray-500'
                                    }`}>
                                        {formData.userType === 'professional' 
                                            ? 'Phone number is required for professional registration and UINS ID assignment'
                                            : 'Provide both email and phone for full registration with UINS ID, or just one for partial registration'
                                        }
                                    </p>
                                </div>

                                {/* Profession/Category Selection */}
                                {formData.userType === 'professional' && (
                                    <div>
                                        <label className={`block text-sm font-medium transition-colors duration-300 ${
                                            isDark ? 'text-gray-200' : 'text-gray-700'
                                        }`}>
                                            Profession <span className="text-red-500 ml-1">*</span>
                                        </label>
                                        <select
                                            required
                                            value={formData.profession}
                                            onChange={(e) => setFormData(prev => ({ ...prev, profession: e.target.value as ProfessionType }))}
                                            className={`mt-1 block w-full rounded-md border px-3 py-2 shadow-sm transition-all duration-300 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary ${
                                                isDark 
                                                    ? 'bg-gray-700 border-gray-600 text-white hover:bg-gray-600 hover:border-gray-500' 
                                                    : 'bg-white border-gray-300 text-gray-900 hover:border-gray-400 hover:shadow-md'
                                            }`}
                                            disabled={loading}
                                        >
                                            <option value="">Select your profession</option>
                                            <option value="MD">Medical Doctor</option>
                                            <option value="DN">Dentist</option>
                                            <option value="NR">Nurse</option>
                                            <option value="PH">Pharmacist</option>
                                            <option value="OP">Optometrist</option>
                                            <option value="PT">Physiotherapist</option>
                                            <option value="PY">Physical Therapist</option>
                                            <option value="ML">Medical Laboratory Scientist</option>
                                            <option value="CP">Clinical Psychologist</option>
                                            <option value="HS">Environmental, Health & Safety (HSE) Professional</option>
                                            <option value="OT" disabled style={{color: '#999', fontStyle: 'italic'}}>Other (Coming Soon)</option>
                                        </select>
                                    </div>
                                )}

                                {formData.userType === 'tutor' && (
                                    <div>
                                        <label className={`block text-sm font-medium transition-colors duration-300 ${
                                            isDark ? 'text-gray-200' : 'text-gray-700'
                                        }`}>
                                            Tutor Category
                                        </label>
                                        <select
                                            value={formData.tutorCategory}
                                            onChange={(e) => setFormData(prev => ({ ...prev, tutorCategory: e.target.value as TutorCategory }))}
                                            className={`mt-1 block w-full rounded-md border px-3 py-2 shadow-sm transition-all duration-300 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary ${
                                                isDark 
                                                    ? 'bg-gray-700 border-gray-600 text-white hover:bg-gray-600 hover:border-gray-500' 
                                                    : 'bg-white border-gray-300 text-gray-900 hover:border-gray-400 hover:shadow-md'
                                            }`}
                                            disabled={loading}
                                        >
                                            <option value="GN">General Tutor</option>
                                            <option value="AC">Academic Tutor</option>
                                            <option value="LG">Language Tutor</option>
                                            <option value="MT">Math Tutor</option>
                                            <option value="SC">Science Tutor</option>
                                            <option value="AR">Arts Tutor</option>
                                            <option value="MU">Music Tutor</option>
                                            <option value="SP">Sports Tutor</option>
                                            <option value="TC">Technology Tutor</option>
                                            <option value="OT">Other</option>
                                        </select>
                                    </div>
                                )}

                                {formData.userType === 'employer' && (
                                    <div>
                                        <label className={`block text-sm font-medium transition-colors duration-300 ${
                                            isDark ? 'text-gray-200' : 'text-gray-700'
                                        }`}>
                                            Employer Category
                                        </label>
                                        <select
                                            value={formData.employerCategory}
                                            onChange={(e) => setFormData(prev => ({ ...prev, employerCategory: e.target.value as EmployerCategory }))}
                                            className={`mt-1 block w-full rounded-md border px-3 py-2 shadow-sm transition-all duration-300 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary ${
                                                isDark 
                                                    ? 'bg-gray-700 border-gray-600 text-white hover:bg-gray-600 hover:border-gray-500' 
                                                    : 'bg-white border-gray-300 text-gray-900 hover:border-gray-400 hover:shadow-md'
                                            }`}
                                            disabled={loading}
                                        >
                                            <option value="GN">General Employer</option>
                                            <option value="HC">Healthcare</option>
                                            <option value="ED">Education</option>
                                            <option value="TC">Technology</option>
                                            <option value="FN">Finance</option>
                                            <option value="LG">Legal</option>
                                            <option value="MF">Manufacturing</option>
                                            <option value="RT">Retail</option>
                                            <option value="HS">Hospitality</option>
                                            <option value="CN">Construction</option>
                                            <option value="TR">Transportation</option>
                                            <option value="AG">Agriculture</option>
                                            <option value="EN">Energy</option>
                                            <option value="RE">Real Estate</option>
                                            <option value="ME">Media</option>
                                            <option value="NP">Non-Profit</option>
                                            <option value="GV">Government</option>
                                            <option value="OT">Other</option>
                                        </select>
                                    </div>
                                )}

                                {formData.userType === 'client' && (
                                    <div>
                                        <label className={`block text-sm font-medium transition-colors duration-300 ${
                                            isDark ? 'text-gray-200' : 'text-gray-700'
                                        }`}>
                                            Client Category
                                        </label>
                                        <select
                                            value={formData.clientCategory}
                                            onChange={(e) => setFormData(prev => ({ ...prev, clientCategory: e.target.value as ClientCategory }))}
                                            className={`mt-1 block w-full rounded-md border px-3 py-2 shadow-sm transition-all duration-300 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary ${
                                                isDark 
                                                    ? 'bg-gray-700 border-gray-600 text-white hover:bg-gray-600 hover:border-gray-500' 
                                                    : 'bg-white border-gray-300 text-gray-900 hover:border-gray-400 hover:shadow-md'
                                            }`}
                                            disabled={loading}
                                        >
                                            <option value="GN">General Client</option>
                                            <option value="IN">Individual</option>
                                            <option value="SM">Small Business</option>
                                            <option value="EN">Enterprise</option>
                                            <option value="NP">Non-Profit</option>
                                            <option value="GV">Government</option>
                                            <option value="ED">Educational Institution</option>
                                            <option value="HC">Healthcare Organization</option>
                                            <option value="OT">Other</option>
                                        </select>
                                    </div>
                                )}

                                {formData.userType === 'student' && (
                                    <div>
                                        <label className={`block text-sm font-medium transition-colors duration-300 ${
                                            isDark ? 'text-gray-200' : 'text-gray-700'
                                        }`}>
                                            Student Level
                                        </label>
                                        <select
                                            value={formData.studentLevel}
                                            onChange={(e) => setFormData(prev => ({ ...prev, studentLevel: e.target.value as StudentLevel }))}
                                            className={`mt-1 block w-full rounded-md border px-3 py-2 shadow-sm transition-all duration-300 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary ${
                                                isDark 
                                                    ? 'bg-gray-700 border-gray-600 text-white hover:bg-gray-600 hover:border-gray-500' 
                                                    : 'bg-white border-gray-300 text-gray-900 hover:border-gray-400 hover:shadow-md'
                                            }`}
                                            disabled={loading}
                                        >
                                            <option value="UG">Undergraduate</option>
                                            <option value="GR">Graduate</option>
                                            <option value="PG">Postgraduate</option>
                                            <option value="PH">PhD</option>
                                            <option value="HS">High School</option>
                                            <option value="MS">Middle School</option>
                                            <option value="ES">Elementary School</option>
                                            <option value="AD">Adult Learner</option>
                                            <option value="PR">Professional Development</option>
                                            <option value="OT">Other</option>
                                        </select>
                                    </div>
                                )}

                                {/* Upline UIN Field - Required for professionals, optional for others */}
                                <div>
                                    <label className={`block text-sm font-medium transition-colors duration-300 ${
                                        isDark ? 'text-gray-200' : 'text-gray-700'
                                    }`}>
                                        Upline UIN {formData.userType === 'professional' ? '(Required for Professionals)' : '(Optional)'}
                                        {formData.userType === 'professional' && <span className="text-red-500 ml-1">*</span>}
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.uplineUIN || ''}
                                        onChange={(e) => setFormData(prev => ({ ...prev, uplineUIN: e.target.value }))}
                                        className={`mt-1 block w-full rounded-md border px-3 py-2 shadow-sm transition-all duration-300 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary ${
                                            isDark 
                                                ? 'bg-gray-700 border-gray-600 text-white placeholder-gray-400 hover:bg-gray-600 hover:border-gray-500' 
                                                : 'bg-white border-gray-300 text-gray-900 placeholder-gray-500 hover:border-gray-400 hover:shadow-md'
                                        } ${formData.userType === 'professional' ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}`}
                                        placeholder={formData.userType === 'professional' ? 'Required: Enter UIN from registered professional (e.g., 1A2)' : 'Enter UIN of referring user (e.g., 1A2)'}
                                        readOnly={!!formData.affiliateLink}
                                        disabled={loading}
                                        required={formData.userType === 'professional'}
                                    />
                                    <p className={`mt-1 text-xs transition-colors duration-300 ${
                                        isDark ? 'text-gray-400' : 'text-gray-500'
                                    }`}>
                                        {formData.userType === 'professional' 
                                            ? 'Professional registration requires a valid UNIS from a previously registered professional. All professionals must be connected to the network traceable to NUMERO UNO (1A1).'
                                            : 'If you were referred by someone, enter their UIN here. If left empty, you\'ll be assigned under NUMERO UNO (1A1).'
                                        }
                                        {formData.affiliateLink && ' (Auto-populated from affiliate link)'}
                                    </p>
                                </div>

                                <div className="flex items-center space-x-2 mt-6 mb-2">
                                    <input
                                        type="checkbox"
                                        id="setup-2fa"
                                        checked={formData.setup2FA}
                                        onChange={(e) => setFormData(prev => ({ ...prev, setup2FA: e.target.checked }))}
                                        className={`h-4 w-4 text-primary border rounded focus:ring-primary transition-colors duration-300 ${
                                            isDark 
                                                ? 'bg-gray-700 border-gray-600 checked:bg-primary checked:border-primary' 
                                                : 'bg-white border-gray-300 checked:bg-primary checked:border-primary'
                                        }`}
                                        disabled={loading}
                                    />
                                    <label htmlFor="setup-2fa" className={`text-sm transition-colors duration-300 ${
                                        isDark ? 'text-gray-200' : 'text-gray-700'
                                    }`}>
                                        Set up Two-Factor Authentication (Recommended)
                                    </label>
                                </div>

                                <motion.button
                                    whileHover={{ scale: loading ? 1 : 1.02 }}
                                    whileTap={{ scale: loading ? 1 : 0.98 }}
                                    type="submit"
                                    disabled={loading}
                                    className={`w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary ${
                                        loading
                                            ? 'bg-gray-400 cursor-not-allowed text-white'
                                            : `bg-primary hover:bg-primary/90 hover:shadow-lg transform hover:-translate-y-0.5 text-primary-foreground ${isDark ? 'hover:bg-white hover:!text-black' : ''}`
                                    } ${isDark ? 'focus:ring-offset-gray-800' : 'focus:ring-offset-white'}`}
                                >
                                    {loading
                                        ? 'Creating Account...'
                                        : `Sign Up as ${tabs.find(t => t.key === activeTab)?.label}`
                                    }
                                </motion.button>

                                <div className="text-center mt-6">
                                    <p className={`text-sm transition-colors duration-300 ${
                                        isDark ? 'text-gray-300' : 'text-gray-600'
                                    }`}>
                                        Already have an account?{' '}
                                        <button
                                            type="button"
                                            onClick={() => navigate('/signin')}
                                            className={`font-medium transition-all duration-300 hover:underline focus:outline-none focus:underline focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded px-1 py-0.5 ${
                                                isDark 
                                                    ? 'text-primary hover:text-white hover:bg-primary focus:ring-offset-gray-800' 
                                                    : 'text-primary hover:text-white hover:bg-primary focus:ring-offset-white'
                                            }`}
                                            disabled={loading}
                                        >
                                            Sign in here
                                        </button>
                                    </p>
                                </div>
                            </motion.form>
                        </AnimatePresence>
                    </motion.div>
                </div>
            </div>
        </>
    );
};

export default SignUpPage;