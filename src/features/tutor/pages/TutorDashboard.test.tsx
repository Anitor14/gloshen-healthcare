import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import TutorDashboard from './TutorDashboard';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { GlohsenScoreProvider } from '@/contexts/GlohsenScoreContext';
import { SoundProvider } from '@/contexts/SoundContext';

// Mock the useAuth hook to provide a mock user
vi.mock('@/contexts/AuthContext', async () => {
    const actual = await vi.importActual('@/contexts/AuthContext');
    return {
        ...actual,
        useAuth: () => ({
            user: {
                id: 'test-tutor-id',
                email: 'tutor@example.com',
                user_metadata: {
                    user_type: 'tutor',
                    full_name: 'Dr. Tutor',
                },
            },
            loading: false,
        }),
    };
});

// A helper component to wrap the test component with all necessary providers
const AllTheProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <MemoryRouter>
      <AuthProvider>
        <ThemeProvider>
          <GlohsenScoreProvider>
            <SoundProvider
                playClickSound={() => {}}
                isSoundEnabled={false}
                toggleSound={() => {}}
                volume={0.5}
                setVolume={() => {}}
            >
              {children}
            </SoundProvider>
          </GlohsenScoreProvider>
        </ThemeProvider>
      </AuthProvider>
    </MemoryRouter>
  );
};

const renderWithProviders = (ui: React.ReactElement, options?: any) =>
  render(ui, { wrapper: AllTheProviders, ...options });


describe('TutorDashboard Integration Test', () => {
  it('should render the main dashboard title', () => {
    renderWithProviders(<TutorDashboard />);

    // Check for the main heading of the dashboard
    // The exact text might vary, so we use a regular expression for flexibility
    const dashboardTitle = screen.getByRole('heading', {
      name: /Tutor Dashboard/i,
      level: 1, // Assuming the main title is an h1
    });

    expect(dashboardTitle).toBeInTheDocument();
  });

  it('should display the welcome message with the tutor\'s name', () => {
    renderWithProviders(<TutorDashboard />);

    // The welcome message might be part of a larger component, so we look for the text
    const welcomeMessage = screen.getByText(/Welcome back, Dr. Tutor/i);
    expect(welcomeMessage).toBeInTheDocument();
  });

  it('should render key sections of the dashboard', () => {
    renderWithProviders(<TutorDashboard />);

    // Check for the presence of key sections by their titles
    expect(screen.getByRole('heading', { name: /Course Overview/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Student Performance/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Earnings/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Recent Activity/i })).toBeInTheDocument();
  });
});
