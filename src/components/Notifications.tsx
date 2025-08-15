import React from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import ProfessionalNotifications from '../pages/ProfessionalNotifications';
import TutorNotifications from '../features/tutor/pages/TutorNotifications';
import StudentNotifications from '../pages/StudentNotifications';
import EmployerNotifications from '../pages/EmployerNotifications';
import ClientNotifications from '../pages/ClientNotifications';

const Notifications: React.FC = () => {
  const { userType: paramUserType } = useParams<{ userType?: string }>();
  const { user } = useAuth();
  
  // Get user type from params, user context, or localStorage
  const userType = paramUserType || 
    user?.user_metadata?.user_type || 
    localStorage.getItem('userType') || 
    'student';

  // Route to the appropriate notification component based on user type
  switch (userType.toLowerCase()) {
    case 'professional':
      return <ProfessionalNotifications />;
    case 'tutor':
      return <TutorNotifications />;
    case 'student':
      return <StudentNotifications />;
    case 'employer':
      return <EmployerNotifications />;
    case 'client':
      return <ClientNotifications />;
    default:
      return <StudentNotifications />; // Default fallback
  }
};

export default Notifications;
