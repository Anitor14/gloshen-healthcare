// @ts-nocheck - Temporary disable for React 19/Types 18 mismatch
import React from "react";
import { AuthProvider } from './contexts/AuthContext';
import { AppContent } from './components/AppContent';

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
