import React from 'react';
import { Outlet } from 'react-router-dom';
import { useLocation } from 'react-router-dom';
import DashboardLayout, { UserType } from './dashboard/DashboardLayout';
import { isAuthenticated, getUserType, getUserName, getPageTitle } from '../utils/appUtils';

export const PublicContentLayout = () => {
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