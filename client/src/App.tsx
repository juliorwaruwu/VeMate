import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { LangProvider } from '@/i18n';
import AppLayout from '@/components/layout/AppLayout';
import ProtectedRoute from '@/components/ProtectedRoute';
import LandingPage from '@/pages/LandingPage';
import LoginPage from '@/pages/LoginPage';
import RegisterPage from '@/pages/RegisterPage';
import DashboardPage from '@/pages/DashboardPage';
import SolveProblemPage from '@/pages/SolveProblemPage';
import SolutionPage from '@/pages/SolutionPage';
import HistoryPage from '@/pages/HistoryPage';
import FavoritesPage from '@/pages/FavoritesPage';
import PracticePage from '@/pages/PracticePage';
import StatisticsPage from '@/pages/StatisticsPage';
import SettingsPage from '@/pages/SettingsPage';

function protectedPage(element: React.ReactNode) {
  return (
    <ProtectedRoute>
      <AppLayout>{element}</AppLayout>
    </ProtectedRoute>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route path="/dashboard" element={protectedPage(<DashboardPage />)} />
      <Route path="/solve" element={protectedPage(<SolveProblemPage />)} />
      <Route path="/solution/:id" element={protectedPage(<SolutionPage />)} />
      <Route path="/history" element={protectedPage(<HistoryPage />)} />
      <Route path="/favorites" element={protectedPage(<FavoritesPage />)} />
      <Route path="/practice" element={protectedPage(<PracticePage />)} />
      <Route path="/statistics" element={protectedPage(<StatisticsPage />)} />
      <Route path="/settings" element={protectedPage(<SettingsPage />)} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LangProvider>
        <BrowserRouter>
          <AuthProvider>
            <div className="min-h-screen bg-surface">
              <AppRoutes />
            </div>
          </AuthProvider>
        </BrowserRouter>
      </LangProvider>
    </ThemeProvider>
  );
}
