// @ts-nocheck - Temporary disable for React 19/Types 18 mismatch
import React, { useEffect } from "react";
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from "./contexts/ThemeContext";
import { GlohsenScoreProvider } from "./contexts/GlohsenScoreContext";
import { AccessibilityProvider } from "./components/accessibility/AccessibilityProvider";
import { SecurityProvider } from "./components/security/SecurityProvider";
import { SoundProvider } from "./contexts/SoundContext";
import { useAppSound } from "./hooks/useAppSound";
import { generateFaviconDataURL } from "./utils/generateFavicon";
import { ErrorBoundary } from './components/ErrorBoundary';
import RoutesConfig from "./config/RoutesConfig";

// AppContent is now a clean component that composes global providers and renders the routes.
// All complex logic has been moved to custom hooks or dedicated components.
const AppContent = () => {
  // All sound logic is now encapsulated in the useAppSound hook.
  const soundContextValue = useAppSound();

  // Effect to generate the dynamic favicon. This is a global concern.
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
    <HelmetProvider>
      <ThemeProvider>
        <AccessibilityProvider>
          <SecurityProvider>
            <GlohsenScoreProvider>
              <SoundProvider {...soundContextValue}>
                <RoutesConfig />
              </SoundProvider>
            </GlohsenScoreProvider>
          </SecurityProvider>
        </AccessibilityProvider>
      </ThemeProvider>
    </HelmetProvider>
  );
};

// Main App component remains simple. Its primary role is to provide the AuthContext.
function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
