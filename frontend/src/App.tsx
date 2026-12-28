import React, { useCallback, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { AppShellPage } from './pages/AppShellPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminPortalPage } from './pages/AdminPortalPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { LegalPage } from './pages/LegalPage';
import { LoadingScreen } from './components/LoadingScreen';
import { GuestOnlyRoute, ProtectedRoute } from './components/ProtectedRoute';
import { ToastProvider } from './components/ToastProvider';
import { AiAssistantWidget } from './components/AiAssistantWidget';

const GuestAiFloatingMount: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  if (user || location.pathname.startsWith('/admin')) return null;
  return <AiAssistantWidget authenticated={false} />;
};

export const App: React.FC = () => {
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashDone = useCallback(() => setShowSplash(false), []);

  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          {showSplash && <LoadingScreen onComplete={handleSplashDone} />}
          <BrowserRouter>
            <Routes>
              {/* Public pages */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/privacy" element={<LegalPage type="privacy" />} />
              <Route path="/terms" element={<LegalPage type="terms" />} />
              <Route path="/loading" element={<LoadingScreen previewMode />} />

              {/* Guest-only pages (signed-in users are redirected to /app) */}
              <Route
                path="/login"
                element={
                  <GuestOnlyRoute>
                    <AuthPage key="auth-shell" mode="login" />
                  </GuestOnlyRoute>
                }
              />
              <Route
                path="/register"
                element={
                  <GuestOnlyRoute>
                    <AuthPage key="auth-shell" mode="register" />
                  </GuestOnlyRoute>
                }
              />
              <Route
                path="/verify-email"
                element={
                  <GuestOnlyRoute>
                    <AuthPage key="auth-shell" mode="verify-email" />
                  </GuestOnlyRoute>
                }
              />
              <Route
                path="/forgot-password"
                element={
                  <GuestOnlyRoute>
                    <AuthPage key="auth-shell" mode="forgot" />
                  </GuestOnlyRoute>
                }
              />
              <Route
                path="/forgot-password/verify-otp"
                element={
                  <GuestOnlyRoute>
                    <AuthPage key="auth-shell" mode="forgot-otp" />
                  </GuestOnlyRoute>
                }
              />
              <Route
                path="/reset-password"
                element={
                  <GuestOnlyRoute>
                    <AuthPage key="auth-shell" mode="reset" />
                  </GuestOnlyRoute>
                }
              />

              {/* Dedicated System Admin Portal (completely separate from user login/app) */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin/*" element={<AdminPortalPage />} />

              {/* Protected app routes (unauthenticated users are redirected to /login) */}
              <Route
                path="/app/*"
                element={
                  <ProtectedRoute>
                    <AppShellPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            <GuestAiFloatingMount />
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
};

export default App;
