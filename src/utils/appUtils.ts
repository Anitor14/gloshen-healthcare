import { UserType } from "../components/dashboard/DashboardLayout";

export const isAuthenticated = (): boolean => localStorage.getItem('isAuthenticated') === 'true';

export const getUserType = (): UserType | null => {
  const userType = localStorage.getItem('userType');
  return userType && ['professional', 'student', 'employer', 'tutor', 'client', 'admin'].includes(userType)
    ? (userType as UserType)
    : null;
};

export const getUserName = (): string | null => localStorage.getItem('userName');

export const getPageTitle = (pathname: string): string => {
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