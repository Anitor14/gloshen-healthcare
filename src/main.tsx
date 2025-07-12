import React from 'react'; // Added React import
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { Toaster } from "@/components/ui/toaster";
import './index.css';
import { ThemeProvider } from './contexts/ThemeContext'; // Import ThemeProvider
import { AuthProvider } from './contexts/AuthContext'; // Import AuthProvider

// Create the root and render the app
const root = createRoot(document.getElementById("root")!);

root.render(
  <React.StrictMode> { /* Added StrictMode */}
    <ThemeProvider> { /* Wrap App with ThemeProvider */}
      <AuthProvider> { /* Wrap App with AuthProvider */}
        <App />
        <Toaster />
      </AuthProvider>
    </ThemeProvider>
  </React.StrictMode>
);
