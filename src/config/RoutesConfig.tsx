import React, { lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route, Outlet, Navigate, useLocation } from "react-router-dom";
import { useAuth } from '../contexts/AuthContext';
import DashboardLayout, { UserType } from "../components/dashboard/DashboardLayout";
import FloatingActionButtons from "../components/FloatingActionButtons";
import GlobalLoader from '../components/GlobalLoader';

// Page Imports using React.lazy for code-splitting
const Home = lazy(() => import("../pages/Home"));
const AboutUs = lazy(() => import("../pages/AboutUs"));
const ContactUs = lazy(() => import("../pages/ContactUs"));
const DashboardPage = lazy(() => import("../pages/ProfessionalDashboard"));
const SignUp = lazy(() => import("../pages/SignUpPage"));
const SignInPage = lazy(() => import("../pages/SignInPage"));
const EmployerDashboard = lazy(() => import("../pages/EmployerDashboard"));
const LocumPracticeSimulator = lazy(() => import("../components/LocumPracticeSimulator"));
const TutorDashboard = lazy(() => import("../features/tutor/pages/TutorDashboard"));
const CreateCoursePage = lazy(() => import("../features/tutor/pages/CreateCoursePage"));
const CreateCoursePage = lazy(() => import("../features/tutor/pages/CreateCoursePage"));
const StudentDashboard = lazy(() => import("../pages/StudentDashboard"));
const ClientDashboard = lazy(() => import("../pages/ClientDashboard"));
const AccountSettings = lazy(() => import("../pages/AccountSettings"));
const ProfessionalNotifications = lazy(() => import("../pages/ProfessionalNotifications"));
const TutorNotifications = lazy(() => import("../features/tutor/pages/TutorNotifications"));
const StudentNotifications = lazy(() => import("../pages/StudentNotifications"));
const EmployerNotifications = lazy(() => import("../pages/EmployerNotifications"));
const ClientNotifications = lazy(() => import("../pages/ClientNotifications"));
const KPITrackingPage = lazy(() => import("../pages/KPITrackingPage"));
const GlohsenScore = lazy(() => import("../pages/GlohsenScore"));
const EmployerCriteriaPage = lazy(() => import("../pages/EmployerCriteriaPage"));
const Blog = lazy(() => import("../pages/Blog"));
const CourseEnrollment = lazy(() => import("../pages/CourseEnrollment"));
const JobBoard = lazy(() => import("../pages/JobBoard"));
const CommunityForum = lazy(() => import("../pages/CommunityForum"));
const GamesAndQuizzes = lazy(() => import("../pages/GamesAndQuizzes"));
const DiagnosisDetective = lazy(() => import("../pages/DiagnosisDetective"));
const GeneralFeedbackForm = lazy(() => import("../pages/GeneralFeedbackForm"));
const EmployerPayment = lazy(() => import("../pages/EmployerPayment"));
const KPIDashboard = lazy(() => import("../pages/KPIDashboard"));
const ProfessionalPurse = lazy(() => import("../pages/ProfessionalPurse"));
const TutorPurse = lazy(() => import("../features/tutor/pages/TutorPurse"));
const ProfileCompletion = lazy(() => import("../pages/ProfileCompletion"));
const AdminDashboard = lazy(() => import("../pages/AdminDashboard"));
const Sitemap = lazy(() => import("../pages/Sitemap"));
const ActivityHistoryPage = lazy(() => import("../pages/ActivityHistoryPage"));
const SignedOutPage = lazy(() => import("../pages/SignedOutPage"));
const MLMDashboard = lazy(() => import("../features/mlm/components/MLMDashboard"));
const MLMTreePage = lazy(() => import("../features/mlm/pages/MLMTreePage"));
const ProfessionalsHandbook = lazy(() => import('../pages/ProfessionalsHandbook'));
const EmployersHandbook = lazy(() => import('../pages/EmployersHandbook'));
const TutorsHandbook = lazy(() => import('../features/tutor/pages/TutorsHandbook'));
const StudentsHandbook = lazy(() => import('../pages/StudentsHandbook'));
const FAQPage = lazy(() => import("../pages/FAQ"));
const PrivacyPolicy = lazy(() => import("../pages/PrivacyPolicy"));
const TermsOfService = lazy(() => import("../pages/TermsOfService"));
const CookieSettings = lazy(() => import("../pages/CookieSettings"));
const RefundPolicy = lazy(() => import("../pages/RefundPolicy"));
const Testimonials = lazy(() => import("../pages/Testimonials"));
const AccessibilityStatement = lazy(() => import("../pages/AccessibilityStatement"));
const Support = lazy(() => import("../pages/Support"));
const FractureFury = lazy(() => import("../pages/FractureFury"));
const MedicalDemo = lazy(() => import("../pages/MedicalDemo"));
const ThreeDModelBonesPage = lazy(() => import("../pages/ThreeDModelBonesPage"));
const SurgicalTrainingPrecision = lazy(() => import("../components/games/SurgicalTrainingPrecision"));
const GamesList = lazy(() => import("../pages/GamesList"));
const FertilitySimulatorPage = lazy(() => import("../pages/FertilitySimulatorPage"));
const ClotQuestPage = lazy(() => import("../pages/ClotQuestPage"));
const ClotQuestLevel1Page = lazy(() => import("../pages/ClotQuestLevel1Page"));
const ClotQuestLevel2Page = lazy(() => import("../pages/ClotQuestLevel2Page"));
const ClotQuestLevel3Page = lazy(() => import("../pages/ClotQuestLevel3Page"));
const ClotQuestLevel4Page = lazy(() => import("../pages/ClotQuestLevel4Page"));
const Notifications = lazy(() => import("../components/Notifications"));

// Helper functions moved from App.tsx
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
    // ... (omitting for brevity, but this would be the full map)
  };

  return customTitles[pathname] || title || "Page";
};

// Layout Components moved from App.tsx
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

// Main Routing Component
const RoutesConfig = () => {
  return (
    <Router>
      <Suspense fallback={<GlobalLoader />}>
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
            <Route path="/tutor/create-course" element={<CreateCoursePage />} />
            <Route path="/dashboard/student" element={<StudentDashboard />} />
            <Route path="/dashboard/client" element={<ClientDashboard />} />
            <Route path="/tutor-notifications" element={<TutorNotifications />} />
            <Route path="/student-notifications" element={<StudentNotifications />} />
            <Route path="/employer-notifications" element={<EmployerNotifications />} />
            <Route path="/client-notifications" element={<ClientNotifications />} />
            <Route path="/professional-notifications" element={<ProfessionalNotifications />} />
            <Route path="/dashboard/:userType/notifications" element={<Notifications />} />
            <Route path="/dashboard/:userType/inbox" element={<Notifications />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/notifications/:userType" element={<Notifications />} />
            <Route path="/notifications/professional" element={<ProfessionalNotifications />} />
            <Route path="/notifications/tutor" element={<TutorNotifications />} />
            <Route path="/notifications/student" element={<StudentNotifications />} />
            <Route path="/notifications/employer" element={<EmployerNotifications />} />
            <Route path="/notifications/client" element={<ClientNotifications />} />
            <Route path="/score" element={<GlohsenScore />} />
            <Route path="/score/calculate" element={<GlohsenScore />} />
            <Route path="/score/details" element={<GlohsenScore />} />
            <Route path="/kpi-tracking" element={<KPITrackingPage />} />
            <Route path="/kpi-dashboard" element={<KPIDashboard />} />
            <Route path="/employer/payment" element={<EmployerPayment />} />
            <Route path="/purse/professional" element={<ProfessionalPurse />} />
            <Route path="/purse/tutor" element={<TutorPurse />} />
            <Route path="/activity" element={<ActivityHistoryPage />} />
            <Route path="/mlm" element={<MLMDashboard userId="temp-user-id" userType="professional" />} />
            <Route path="/mlm-tree" element={<MLMTreePage />} />
          </Route>
        </Routes>
      </Suspense>
      <FloatingActionButtons />
    </Router>
  );
};

export default RoutesConfig;

import React, { lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route, Outlet, Navigate, useLocation } from "react-router-dom";
import { useAuth } from '../contexts/AuthContext';
import DashboardLayout, { UserType } from "../components/dashboard/DashboardLayout";
import FloatingActionButtons from "../components/FloatingActionButtons";
import MedicalLoadingOverlay from '../components/MedicalLoadingOverlay';
import ErrorBoundary from '../components/common/ErrorBoundary';

// Page Imports using React.lazy for code-splitting
const Home = lazy(() => import("../pages/Home"));
const AboutUs = lazy(() => import("../pages/AboutUs"));
const ContactUs = lazy(() => import("../pages/ContactUs"));
const DashboardPage = lazy(() => import("../pages/ProfessionalDashboard"));
const SignUp = lazy(() => import("../pages/SignUpPage"));
const SignInPage = lazy(() => import("../pages/SignInPage"));
const EmployerDashboard = lazy(() => import("../pages/EmployerDashboard"));
const LocumPracticeSimulator = lazy(() => import("../components/LocumPracticeSimulator"));
const TutorDashboard = lazy(() => import("../features/tutor/pages/TutorDashboard"));
const StudentDashboard = lazy(() => import("../pages/StudentDashboard"));
const ClientDashboard = lazy(() => import("../pages/ClientDashboard"));
const AccountSettings = lazy(() => import("../pages/AccountSettings"));
const ProfessionalNotifications = lazy(() => import("../pages/ProfessionalNotifications"));
const TutorNotifications = lazy(() => import("../features/tutor/pages/TutorNotifications"));
const StudentNotifications = lazy(() => import("../pages/StudentNotifications"));
const EmployerNotifications = lazy(() => import("../pages/EmployerNotifications"));
const ClientNotifications = lazy(() => import("../pages/ClientNotifications"));
const KPITrackingPage = lazy(() => import("../pages/KPITrackingPage"));
const GlohsenScore = lazy(() => import("../pages/GlohsenScore"));
const EmployerCriteriaPage = lazy(() => import("../pages/EmployerCriteriaPage"));
const Blog = lazy(() => import("../pages/Blog"));
const CourseEnrollment = lazy(() => import("../pages/CourseEnrollment"));
const JobBoard = lazy(() => import("../pages/JobBoard"));
const CommunityForum = lazy(() => import("../pages/CommunityForum"));
const GamesAndQuizzes = lazy(() => import("../pages/GamesAndQuizzes"));
const DiagnosisDetective = lazy(() => import("../pages/DiagnosisDetective"));
const GeneralFeedbackForm = lazy(() => import("../pages/GeneralFeedbackForm"));
const EmployerPayment = lazy(() => import("../pages/EmployerPayment"));
const KPIDashboard = lazy(() => import("../pages/KPIDashboard"));
const ProfessionalPurse = lazy(() => import("../pages/ProfessionalPurse"));
const TutorPurse = lazy(() => import("../features/tutor/pages/TutorPurse"));
const ProfileCompletion = lazy(() => import("../pages/ProfileCompletion"));
const AdminDashboard = lazy(() => import("../pages/AdminDashboard"));
const Sitemap = lazy(() => import("../pages/Sitemap"));
const ActivityHistoryPage = lazy(() => import("../pages/ActivityHistoryPage"));
const SignedOutPage = lazy(() => import("../pages/SignedOutPage"));
const MLMDashboard = lazy(() => import("../features/mlm/components/MLMDashboard"));
const MLMTreePage = lazy(() => import("../features/mlm/pages/MLMTreePage"));
const ProfessionalsHandbook = lazy(() => import('../pages/ProfessionalsHandbook'));
const EmployersHandbook = lazy(() => import('../pages/EmployersHandbook'));
const TutorsHandbook = lazy(() => import('../features/tutor/pages/TutorsHandbook'));
const StudentsHandbook = lazy(() => import('../pages/StudentsHandbook'));
const FAQPage = lazy(() => import("../pages/FAQ"));
const PrivacyPolicy = lazy(() => import("../pages/PrivacyPolicy"));
const TermsOfService = lazy(() => import("../pages/TermsOfService"));
const CookieSettings = lazy(() => import("../pages/CookieSettings"));
const RefundPolicy = lazy(() => import("../pages/RefundPolicy"));
const Testimonials = lazy(() => import("../pages/Testimonials"));
const AccessibilityStatement = lazy(() => import("../pages/AccessibilityStatement"));
const Support = lazy(() => import("../pages/Support"));
const FractureFury = lazy(() => import("../pages/FractureFury"));
const MedicalDemo = lazy(() => import("../pages/MedicalDemo"));
const ThreeDModelBonesPage = lazy(() => import("../pages/ThreeDModelBonesPage"));
const SurgicalTrainingPrecision = lazy(() => import("../components/games/SurgicalTrainingPrecision"));

const FertilitySimulatorPage = lazy(() => import("../pages/FertilitySimulatorPage"));
const ClotQuestPage = lazy(() => import("../pages/ClotQuestPage"));
const ClotQuestLevel1Page = lazy(() => import("../pages/ClotQuestLevel1Page"));
const ClotQuestLevel2Page = lazy(() => import("../pages/ClotQuestLevel2Page"));
const ClotQuestLevel3Page = lazy(() => import("../pages/ClotQuestLevel3Page"));
const ClotQuestLevel4Page = lazy(() => import("../pages/ClotQuestLevel4Page"));
const Notifications = lazy(() => import("../components/Notifications"));

// Helper functions moved from App.tsx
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
    // ... (omitting for brevity, but this would be the full map)
  };

  return customTitles[pathname] || title || "Page";
};

// Layout Components moved from App.tsx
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

// Main Routing Component
const RoutesConfig = () => {
  return (
    <Router future={{ v7_startTransition: true }}>
      <Suspense fallback={<MedicalLoadingOverlay type="route" />}>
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
            <Route path="/community" element={<CommunityForum />} />
            <Route path="/games-quizzes" element={<GamesAndQuizzes />} />
            <Route path="/diagnosis-detective" element={<DiagnosisDetective />} />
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

            <Route path="/surgical-training" element={<SurgicalTrainingPrecision />} />
            <Route path="/surgical-training-precision" element={<SurgicalTrainingPrecision />} />
            <Route path="/games/fertility-simulator" element={<FertilitySimulatorPage />} />
            <Route path="/games/clotquest" element={<ErrorBoundary><ClotQuestPage /></ErrorBoundary>} />
              <Route path="/clotquest" element={<ErrorBoundary><ClotQuestPage /></ErrorBoundary>} />
              <Route path="/clotquest/level1" element={<ErrorBoundary><ClotQuestLevel1Page /></ErrorBoundary>} />
              <Route path="/clotquest/level2" element={<ErrorBoundary><ClotQuestLevel2Page /></ErrorBoundary>} />
              <Route path="/clotquest/level3" element={<ErrorBoundary><ClotQuestLevel3Page /></ErrorBoundary>} />
              <Route path="/clotquest/level4" element={<ErrorBoundary><ClotQuestLevel4Page /></ErrorBoundary>} />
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
            <Route path="/tutor-notifications" element={<TutorNotifications />} />
            <Route path="/student-notifications" element={<StudentNotifications />} />
            <Route path="/employer-notifications" element={<EmployerNotifications />} />
            <Route path="/client-notifications" element={<ClientNotifications />} />
            <Route path="/professional-notifications" element={<ProfessionalNotifications />} />
            <Route path="/dashboard/:userType/notifications" element={<Notifications />} />
            <Route path="/dashboard/:userType/inbox" element={<Notifications />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/notifications/:userType" element={<Notifications />} />
            <Route path="/notifications/professional" element={<ProfessionalNotifications />} />
            <Route path="/notifications/tutor" element={<TutorNotifications />} />
            <Route path="/notifications/student" element={<StudentNotifications />} />
            <Route path="/notifications/employer" element={<EmployerNotifications />} />
            <Route path="/notifications/client" element={<ClientNotifications />} />
            <Route path="/score" element={<GlohsenScore />} />
            <Route path="/score/calculate" element={<GlohsenScore />} />
            <Route path="/score/details" element={<GlohsenScore />} />
            <Route path="/kpi-tracking" element={<KPITrackingPage />} />
            <Route path="/kpi-dashboard" element={<KPIDashboard />} />
            <Route path="/employer/payment" element={<EmployerPayment />} />
            <Route path="/purse/professional" element={<ProfessionalPurse />} />
            <Route path="/purse/tutor" element={<TutorPurse />} />
            <Route path="/activity" element={<ActivityHistoryPage />} />
            <Route path="/mlm" element={<MLMDashboard userId="temp-user-id" userType="professional" />} />
            <Route path="/mlm-tree" element={<MLMTreePage />} />
          </Route>
        </Routes>
      </Suspense>
      <FloatingActionButtons />
    </Router>
  );
};

export default RoutesConfig;
