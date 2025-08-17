import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { AuthenticatedLayout } from '../components/AuthenticatedLayout';
import { PublicContentLayout } from '../components/PublicContentLayout';
import Home from '../pages/Home';
import AboutUs from '../pages/AboutUs';
import ContactUs from '../pages/ContactUs';
import DashboardPage from '../pages/ProfessionalDashboard';
import SignUp from '../pages/SignUpPage';
import SignInPage from '../pages/SignInPage';
import EmployerDashboard from '../pages/EmployerDashboard';
import LocumPracticeSimulator from '../components/LocumPracticeSimulator';
import TutorDashboard from '../pages/TutorDashboard';
import StudentDashboard from '../pages/StudentDashboard';
import ClientDashboard from '../pages/ClientDashboard';
import AccountSettings from '../pages/AccountSettings';
import ProfessionalNotifications from '../pages/ProfessionalNotifications';
import TutorNotifications from '../pages/TutorNotifications';
import StudentNotifications from '../pages/StudentNotifications';
import EmployerNotifications from '../pages/EmployerNotifications';
import ClientNotifications from '../pages/ClientNotifications';
import KPITrackingPage from '../pages/KPITrackingPage';
import GlohsenScore from '../pages/GlohsenScore';
import EmployerCriteriaPage from '../pages/EmployerCriteriaPage';
import Blog from '../pages/Blog';
import CourseEnrollment from '../pages/CourseEnrollment';
import JobBoard from '../pages/JobBoard';
import CommunityForum from '../pages/CommunityForum';
import GamesAndQuizzes from '../pages/GamesAndQuizzes';
import DiagnosisDetective from '../pages/DiagnosisDetective';
import GeneralFeedbackForm from '../pages/GeneralFeedbackForm';
import EmployerPayment from '../pages/EmployerPayment';
import KPIDashboard from '../pages/KPIDashboard';
import ProfessionalPurse from '../pages/ProfessionalPurse';
import TutorPurse from '../pages/TutorPurse';
import ProfileCompletion from '../pages/ProfileCompletion';
import AdminDashboard from '../pages/AdminDashboard';
import Sitemap from '../pages/Sitemap';
import ActivityHistoryPage from '../pages/ActivityHistoryPage';
import SignedOutPage from '../pages/SignedOutPage';
import MLMDashboard from '../components/dashboard/MLMDashboard';
import MLMTreePage from '../pages/MLMTreePage';
import ProfessionalsHandbook from '../pages/ProfessionalsHandbook';
import EmployersHandbook from '../pages/EmployersHandbook';
import TutorsHandbook from '../pages/TutorsHandbook';
import StudentsHandbook from '../pages/StudentsHandbook';
import FAQPage from '../pages/FAQ';
import PrivacyPolicy from '../pages/PrivacyPolicy';
import TermsOfService from '../pages/TermsOfService';
import CookieSettings from '../pages/CookieSettings';
import RefundPolicy from '../pages/RefundPolicy';
import Testimonials from '../pages/Testimonials';
import AccessibilityStatement from '../pages/AccessibilityStatement';
import Support from '../pages/Support';
import FractureFury from '../pages/FractureFury';
import MedicalDemo from '../pages/MedicalDemo';
import ThreeDModelBonesPage from '../pages/ThreeDModelBonesPage';
import SurgicalTrainingPrecision from '../components/games/SurgicalTrainingPrecision';

import FertilitySimulatorPage from '../pages/FertilitySimulatorPage';
import ClotQuestPage from '../pages/ClotQuestPage';
import ClotQuestLevel1Page from '../pages/ClotQuestLevel1Page';
import ClotQuestLevel2Page from '../pages/ClotQuestLevel2Page';
import ClotQuestLevel3Page from '../pages/ClotQuestLevel3Page';
import ClotQuestLevel4Page from '../pages/ClotQuestLevel4Page';
import Notifications from '../components/Notifications';
import { ErrorBoundary } from '../components/ErrorBoundary';

export const RoutesConfig = () => (
  <Routes>
    <Route errorElement={<ErrorBoundary />}>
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

        <Route path="/surgical-training" element={<SurgicalTrainingPrecision />} />
        <Route path="/surgical-training-precision" element={<SurgicalTrainingPrecision />} />
        <Route path="/games/fertility-simulator" element={<FertilitySimulatorPage />} />
        <Route path="/games/clotquest" element={<ClotQuestPage />} />
            <Route path="/clotquest" element={<ClotQuestPage />} />
        <Route path="/clotquest/level1" element={<ClotQuestLevel1Page />} />
        <Route path="/clotquest/level2" element={<ClotQuestLevel2Page />} />
        <Route path="/clotquest/level3" element={<ClotQuestLevel3Page />} />
        <Route path="/clotquest/level4" element={<ClotQuestLevel4Page />} />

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
    </Route>
  </Routes>
);