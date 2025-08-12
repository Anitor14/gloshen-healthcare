// @ts-nocheck - Temporary disable for React 19/Types 18 mismatch
import React from "react";
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { BrowserRouter as Router, Routes, Route, Outlet, Navigate, useLocation } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import { ThemeProvider } from "./contexts/ThemeContext";
import { GlohsenScoreProvider } from "./contexts/GlohsenScoreContext";
import { AccessibilityProvider } from "./components/accessibility/AccessibilityProvider";
import { SecurityProvider } from "./components/security/SecurityProvider";
import { SoundProvider } from "./contexts/SoundContext";
import { audioPlayer } from "./utils/AudioPlayer";
import { generateFaviconDataURL } from "./utils/generateFavicon";
import FloatingActionButtons from "./components/FloatingActionButtons";

import Home from "./pages/Home";
import AboutUs from "./pages/AboutUs";
import ContactUs from "./pages/ContactUs";
import DashboardPage from "./pages/ProfessionalDashboard";
import SignUp from "./pages/SignUpPage";
import SignInPage from "./pages/SignInPage";
import EmployerDashboard from "./pages/EmployerDashboard";
import LocumPracticeSimulator from "./components/LocumPracticeSimulator";
import TutorDashboard from "./pages/TutorDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import ClientDashboard from "./pages/ClientDashboard";
import AccountSettings from "./pages/AccountSettings";
import ProfessionalNotifications from "./pages/ProfessionalNotifications";
import TutorNotifications from "./pages/TutorNotifications";
import StudentNotifications from "./pages/StudentNotifications";
import EmployerNotifications from "./pages/EmployerNotifications";
import ClientNotifications from "./pages/ClientNotifications";
import KPITrackingPage from "./pages/KPITrackingPage";
import GlohsenScore from "./pages/GlohsenScore";
import EmployerCriteriaPage from "./pages/EmployerCriteriaPage";
import Blog from "./pages/Blog";
import CourseEnrollment from "./pages/CourseEnrollment";
import JobBoard from "./pages/JobBoard";
import CommunityForum from "./pages/CommunityForum";
import GamesAndQuizzes from "./pages/GamesAndQuizzes";
import DiagnosisDetective from "./pages/DiagnosisDetective";
import GeneralFeedbackForm from "./pages/GeneralFeedbackForm";
import EmployerPayment from "./pages/EmployerPayment";
import KPIDashboard from "./pages/KPIDashboard";
import ProfessionalPurse from "./pages/ProfessionalPurse";
import TutorPurse from "./pages/TutorPurse";
import ProfileCompletion from "./pages/ProfileCompletion";
import AdminDashboard from "./pages/AdminDashboard";
import Sitemap from "./pages/Sitemap";
import ActivityHistoryPage from "./pages/ActivityHistoryPage";
import DashboardLayout, { UserType } from "./components/dashboard/DashboardLayout";
import SignedOutPage from "./pages/SignedOutPage";
import MLMDashboard from "./components/dashboard/MLMDashboard";
import MLMTreePage from "./pages/MLMTreePage";
import ProfessionalsHandbook from './pages/ProfessionalsHandbook';
import EmployersHandbook from './pages/EmployersHandbook';
import TutorsHandbook from './pages/TutorsHandbook';
import StudentsHandbook from './pages/StudentsHandbook';
import FAQPage from "./pages/FAQ";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import CookieSettings from "./pages/CookieSettings";
import RefundPolicy from "./pages/RefundPolicy";
import Testimonials from "./pages/Testimonials";
import AccessibilityStatement from "./pages/AccessibilityStatement";
import Support from "./pages/Support";
import FractureFury from "./pages/FractureFury";
import MedicalDemo from "./pages/MedicalDemo";
import ThreeDModelBonesPage from "./pages/ThreeDModelBonesPage";
import SurgicalTrainingPrecision from "./components/games/SurgicalTrainingPrecision";
import GamesList from "./pages/GamesList";
import FertilitySimulatorPage from "./pages/FertilitySimulatorPage";
import ClotQuestPage from "./pages/ClotQuestPage";
import ClotQuestLevel1Page from "./pages/ClotQuestLevel1Page";
import ClotQuestLevel2Page from "./pages/ClotQuestLevel2Page";
import ClotQuestLevel3Page from "./pages/ClotQuestLevel3Page";
import ClotQuestLevel4Page from "./pages/ClotQuestLevel4Page";
import Notifications from "./components/Notifications";

// Helper functions
const isAuthenticated = (): boolean => localStorage.getItem('isAuthenticated') === 'true';

const getUserType = (): UserType | null => {
  const userType = localStorage.getItem('userType');
  return userType && ['professional', 'student', 'employer', 'tutor', 'client', 'admin'].includes(userType)
    ? (userType as UserType)
    : null;
};

const getUserName = (): string | null => localStorage.getItem('userName');

const getPageTitle = (pathname: string): string => {
  const pathParts = pathname.split('/').filter(part => part);
  if (pathParts.length === 0 && pathname === '/') return "Home";

  let title = pathParts
    .map(part => part.replace(/-/g, ' '))
    .map(part => part.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '))
    .join(' > ');

  const customTitles: { [key: string]: string } = {
    "/dashboard/professional": "Professional Dashboard",
    "/dashboard/employer": "Employer Dashboard",
    "/dashboard/tutor": "Tutor Dashboard",
    "/dashboard/student": "Student Dashboard",
    "/dashboard/client": "Client Dashboard",
    "/account-settings": "Account Settings",
    "/score": "Glohsen Score Results",
    "/score/calculate": "Glohsen Score Calculator",
    "/score/details": "Glohsen Score Details",
    "/employer/criteria": "Employer Criteria",
    "/employer/payment": "Employer Payment",
    "/kpi-tracking": "KPI Tracking",
    "/kpi-dashboard": "KPI Dashboard",
    "/purse/professional": "Professional Purse",
    "/purse/tutor": "Tutor Purse",
    "/courses": "Courses",
    "/job-board": "Job Board",
    "/community-forum": "Community Forum",
    "/games-quizzes": "Games & Quizzes",
    "/games-list": "Medical Training Games",
    "/surgical-training": "Surgical Eye-Hand Coordination Training",
    "/ball-arrangement": "Ball Arrangement Surgical Training",
    "/3d-model-bones": "3D Model Bones - Complete Human Skeleton",
    "/3d-bones": "3D Model Bones - Complete Human Skeleton", 
    "/bones-3d": "3D Model Bones - Complete Human Skeleton",
    "/fracture-fury": "Fracture Fury Game",
    "/medical-demo": "Medical Visualization Demo",
    "/blog": "Blog",
    "/feedback": "Feedback",
    "/profile-completion": "Complete Your Profile",
    "/admin/dashboard": "Admin Dashboard",
    "/sitemap": "Site Map",
    "/activity": "Activity History",
    "/mlm-tree": "MLM Network Tree",
    "/signin": "Sign In",
    "/login": "Sign In"
  };

  return customTitles[pathname] || title || "Page";
};

// Authenticated layout
const AuthenticatedLayout = () => {
  const location = useLocation();
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="text-center">Loading...</div></div>;
  }

  if (!user) return <Navigate to="/signin" replace />;

  const userType = user.user_metadata?.user_type || 'student';
  const userName = user.user_metadata?.full_name || user.email || 'User';
  const pageTitle = getPageTitle(location.pathname);

  return (
    <DashboardLayout userType={userType as UserType} userName={userName} pageTitle={pageTitle}>
      <Outlet />
    </DashboardLayout>
  );
};

// Public content layout with sidebar if logged in
const PublicContentLayout = () => {
  const location = useLocation();

  if (isAuthenticated()) {
    const userType = getUserType() || 'student';
    const userName = getUserName() || 'User';
    const pageTitle = getPageTitle(location.pathname);

    return (
      <DashboardLayout userType={userType} userName={userName} pageTitle={pageTitle}>
        <Outlet />
      </DashboardLayout>
    );
  }

  return <Outlet />;
};

// App content
const AppContent = () => {
  const [isSoundEnabled, setIsSoundEnabled] = useState(false);
  const [hasUserInteracted, setHasUserInteracted] = useState(false);
  const [volume, setVolume] = useState(0.5);

  useEffect(() => {
    audioPlayer.muted = true;
    audioPlayer.preload(['/click.mp3', '/page-turn.mp3']);

    const enableAudio = () => {
      if (!hasUserInteracted) {
        setHasUserInteracted(true);
        audioPlayer.muted = false;
        setIsSoundEnabled(true);
        audioPlayer.play('/click.mp3', volume).catch(console.warn);
        document.removeEventListener('click', enableAudio);
        document.removeEventListener('keydown', enableAudio);
        document.removeEventListener('touchstart', enableAudio);
      }
    };

    document.addEventListener('click', enableAudio);
    document.addEventListener('keydown', enableAudio);
    document.addEventListener('touchstart', enableAudio);

    return () => {
      document.removeEventListener('click', enableAudio);
      document.removeEventListener('keydown', enableAudio);
      document.removeEventListener('touchstart', enableAudio);
    };
  }, [hasUserInteracted, volume]);

  const playClickSound = useCallback(() => {
    if (isSoundEnabled && hasUserInteracted) {
      audioPlayer.play('/click.mp3', volume).catch(console.warn);
    }
  }, [isSoundEnabled, hasUserInteracted, volume]);

  const toggleSound = useCallback(() => {
    const muted = audioPlayer.toggleMute();
    setIsSoundEnabled(!muted);
  }, []);

  useEffect(() => {
    const faviconDataURL = generateFaviconDataURL(32);
    if (faviconDataURL) {
      let favicon = document.querySelector('link[rel="icon"]') as HTMLLinkElement;
      if (!favicon) {
        favicon = document.createElement('link');
        favicon.rel = 'icon';
        favicon.type = 'image/png';
        document.head.appendChild(favicon);
      }
      favicon.href = faviconDataURL;
    }
  }, []);

  return (
    <ThemeProvider>
      <AccessibilityProvider>
        <SecurityProvider>
          <GlohsenScoreProvider>
            <SoundProvider
              playClickSound={playClickSound}
              isSoundEnabled={isSoundEnabled}
              toggleSound={toggleSound}
              volume={volume}
              setVolume={setVolume}
            >
              <Router>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<Home />} />
                  <Route path="/about-us" element={<AboutUs />} />
                  <Route path="/contact-us" element={<ContactUs />} />
                  <Route path="/testimonials" element={<Testimonials />} />
                  <Route path="/signup" element={<SignUp />} />
                  <Route path="/signin" element={<SignInPage />} />
                  <Route path="/login" element={<SignInPage />} />
                  <Route path="/sitemap" element={<Sitemap />} />
                  <Route path="/signed-out" element={<SignedOutPage />} />
                  <Route path="/profile-completion" element={<ProfileCompletion />} />
                  <Route path="/admin/dashboard" element={<AdminDashboard />} />
                  <Route path="/account-settings" element={<AccountSettings />} />
                  <Route path="/account-settings/:userType" element={<AccountSettings />} />

                  {/* Public With Optional Sidebar */}
                  <Route element={<PublicContentLayout />}>
                    <Route path="/courses" element={<CourseEnrollment />} />
                    <Route path="/job-board" element={<JobBoard />} />
                    <Route path="/community-forum" element={<CommunityForum />} />
                    <Route path="/games-quizzes" element={<GamesAndQuizzes />} />
                    <Route path="/diagnosis-detective" element={<DiagnosisDetective />} />

                    {/* Employer Criteria - moved to public routes */}
                    <Route path="/employer/criteria" element={<EmployerCriteriaPage />} />
                    <Route path="/employer-criteria" element={<EmployerCriteriaPage />} />

                <Route path="/fracture-fury" element={<FractureFury />} />
                <Route path="/medical-demo" element={<MedicalDemo />} />
                <Route path="/3d-model-bones" element={<ThreeDModelBonesPage />} />
                <Route path="/3d-bones" element={<ThreeDModelBonesPage />} />
                <Route path="/bones-3d" element={<ThreeDModelBonesPage />} />
                <Route path="/medical-visualization" element={<MedicalDemo />} />
                <Route path="/medical-quizzes-games" element={<GamesAndQuizzes />} />
                <Route path="/games" element={<GamesAndQuizzes />} />
                <Route path="/quizzes" element={<GamesAndQuizzes />} />
                <Route path="/locum-practice-simulator" element={<LocumPracticeSimulator />} />
                <Route path="/games-list" element={<GamesList />} />
                <Route path="/surgical-training" element={<SurgicalTrainingPrecision />} />
                <Route path="/surgical-training-precision" element={<SurgicalTrainingPrecision />} />
                <Route path="/games/fertility-simulator" element={<FertilitySimulatorPage />} />
                    <Route path="/games/clotquest" element={<ClotQuestPage />} />
                    <Route path="/level1" element={<ClotQuestLevel1Page />} />
                    <Route path="/level2" element={<ClotQuestLevel2Page />} />
                    <Route path="/level3" element={<ClotQuestLevel3Page />} />
                    <Route path="/level4" element={<ClotQuestLevel4Page />} />

                    <Route path="/blog" element={<Blog />} />
                    <Route path="/feedback" element={<GeneralFeedbackForm />} />
                    <Route path="/ProfessionalsHandbook" element={<ProfessionalsHandbook />} />
                    <Route path="/EmployersHandbook" element={<EmployersHandbook />} />
                    <Route path="/TutorsHandbook" element={<TutorsHandbook />} />
                    <Route path="/StudentsHandbook" element={<StudentsHandbook />} />
                    <Route path="/faq" element={<FAQPage />} />
                    <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                    <Route path="/terms-of-service" element={<TermsOfService />} />
                    <Route path="/cookie-settings" element={<CookieSettings />} />
                    <Route path="/refund-policy" element={<RefundPolicy />} />
                    <Route path="/accessibility" element={<AccessibilityStatement />} />
                    <Route path="/support" element={<Support />} />
                    <Route path="/general-feedback" element={<GeneralFeedbackForm />} />
                  </Route>

                  {/* Authenticated Routes */}
                  <Route element={<AuthenticatedLayout />}>
                    <Route path="/dashboard/professional" element={<DashboardPage />} />
                    <Route path="/dashboard/employer" element={<EmployerDashboard />} />
                    <Route path="/dashboard/tutor" element={<TutorDashboard />} />
                    <Route path="/dashboard/student" element={<StudentDashboard />} />
                    <Route path="/dashboard/client" element={<ClientDashboard />} />

                    
                    {/* Specific Notification Routes */}
                    <Route path="/tutor-notifications" element={<TutorNotifications />} />
                    <Route path="/student-notifications" element={<StudentNotifications />} />
                    <Route path="/employer-notifications" element={<EmployerNotifications />} />
                    <Route path="/client-notifications" element={<ClientNotifications />} />
                    <Route path="/professional-notifications" element={<ProfessionalNotifications />} />

                    {/* Notifications */}
                    <Route path="/dashboard/:userType/notifications" element={<Notifications />} />
                    <Route path="/dashboard/:userType/inbox" element={<Notifications />} />
                    <Route path="/notifications" element={<Notifications />} />
                    <Route path="/notifications/:userType" element={<Notifications />} />
                    <Route path="/notifications/professional" element={<ProfessionalNotifications />} />
                    <Route path="/notifications/tutor" element={<TutorNotifications />} />
                    <Route path="/notifications/student" element={<StudentNotifications />} />
                    <Route path="/notifications/employer" element={<EmployerNotifications />} />
                    <Route path="/notifications/client" element={<ClientNotifications />} />

                    {/* Score & KPI */}
                    <Route path="/score" element={<GlohsenScore />} />
                    <Route path="/score/calculate" element={<GlohsenScore />} />
                    <Route path="/score/details" element={<GlohsenScore />} />
                    <Route path="/kpi-tracking" element={<KPITrackingPage />} />
                    <Route path="/kpi-dashboard" element={<KPIDashboard />} />

                    {/* Employer */}
                    <Route path="/employer/payment" element={<EmployerPayment />} />

                    {/* Wallet/Purse */}
                    <Route path="/purse/professional" element={<ProfessionalPurse />} />
                    <Route path="/purse/tutor" element={<TutorPurse />} />

                    {/* Others */}
                    <Route path="/activity" element={<ActivityHistoryPage />} />
                    <Route path="/mlm" element={<MLMDashboard userId="temp-user-id" userType="professional" />} />
                    <Route path="/mlm-tree" element={<MLMTreePage />} />
                  </Route>
                </Routes>
                <FloatingActionButtons />
              </Router>
            </SoundProvider>
          </GlohsenScoreProvider>
        </SecurityProvider>
      </AccessibilityProvider>
    </ThemeProvider>
  );
};

// Main App
function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
