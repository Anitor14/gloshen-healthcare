import React, { useEffect, useState, useCallback } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from '../contexts/ThemeContext';
import { GlohsenScoreProvider } from '../contexts/GlohsenScoreContext';
import { AccessibilityProvider } from './accessibility/AccessibilityProvider';
import { SecurityProvider } from './security/SecurityProvider';
import { SoundProvider } from '../contexts/SoundContext';
import { audioPlayer } from '../utils/AudioPlayer';
import { generateFaviconDataURL } from '../utils/generateFavicon';
import FloatingActionButtons from './FloatingActionButtons';
import { RoutesConfig } from '../routes/RoutesConfig';
import { AuthenticatedLayout } from './AuthenticatedLayout';
import { PublicContentLayout } from './PublicContentLayout';

import Home from '../pages/Home';
import AboutUs from '../pages/AboutUs';
import ContactUs from '../pages/ContactUs';
import DashboardPage from '../pages/ProfessionalDashboard';
import SignUp from '../pages/SignUpPage';
import SignInPage from '../pages/SignInPage';
import EmployerDashboard from '../pages/EmployerDashboard';
import LocumPracticeSimulator from './LocumPracticeSimulator';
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
import MLMDashboard from './dashboard/MLMDashboard';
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
import SurgicalTrainingPrecision from './games/SurgicalTrainingPrecision';
import GamesList from '../pages/GamesList';
import FertilitySimulatorPage from '../pages/FertilitySimulatorPage';
import ClotQuestPage from '../pages/ClotQuestPage';
import ClotQuestLevel1Page from '../pages/ClotQuestLevel1Page';
import ClotQuestLevel2Page from '../pages/ClotQuestLevel2Page';
import ClotQuestLevel3Page from '../pages/ClotQuestLevel3Page';
import ClotQuestLevel4Page from '../pages/ClotQuestLevel4Page';
import Notifications from './Notifications';

export const AppContent = () => {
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
              <BrowserRouter>
                <RoutesConfig />
                <FloatingActionButtons />
              </BrowserRouter>
            </SoundProvider>
          </GlohsenScoreProvider>
        </SecurityProvider>
      </AccessibilityProvider>
    </ThemeProvider>
  );
};