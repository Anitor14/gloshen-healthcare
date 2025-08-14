import React from 'react';
import { useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import DashboardLayout, { UserType } from './dashboard/DashboardLayout';
import { getPageTitle } from '../utils/appUtils';

export const AuthenticatedLayout = () => {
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