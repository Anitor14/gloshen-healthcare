import React from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Users, Settings, LogOut } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { useTheme } from '@/hooks/useTheme';

const EmployerSidebar: React.FC = () => {
  const { isDarkMode } = useTheme();

  return (
    <div className={`w-64 h-screen fixed left-0 top-0 ${isDarkMode ? 'bg-gray-800 text-white' : 'bg-white text-gray-800'} border-r border-gray-200 dark:border-gray-700 overflow-y-auto`}>
      <div className="p-6">
        <h2 className="text-xl font-bold mb-8">Employer Dashboard</h2>
        <nav className="space-y-2">
          <Link to="/employer/dashboard">
            <Button variant="ghost" className="w-full justify-start">
              <Briefcase className="mr-2 h-4 w-4" />
              Dashboard
            </Button>
          </Link>
          <Link to="/employer/criteria">
            <Button variant="ghost" className="w-full justify-start">
              <Users className="mr-2 h-4 w-4" />
              Search Criteria
            </Button>
          </Link>
          <Link to="/employer/settings">
            <Button variant="ghost" className="w-full justify-start">
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </Button>
          </Link>
          <Button variant="ghost" className="w-full justify-start text-red-500">
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </nav>
      </div>
    </div>
  );
};

export { EmployerSidebar };