/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { AppShell } from './components/AppShell.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { CoursesPage } from './pages/CoursesPage.tsx';
import { StudyNotesPage } from './pages/StudyNotesPage.tsx';
import { QuizzesPage } from './pages/QuizzesPage.tsx';
import { FlashcardsPage } from './pages/FlashcardsPage.tsx';
import { AnalyticsPage } from './pages/AnalyticsPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';

const ProtectedWorkspace: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { firebaseUser, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-sm text-slate-500">
        Loading workspace...
      </div>
    );
  }

  if (!firebaseUser) {
    return <Navigate to="/" replace />;
  }

  return <AppShell>{children}</AppShell>;
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedWorkspace>
                  <DashboardPage />
                </ProtectedWorkspace>
              }
            />
            <Route
              path="/courses"
              element={
                <ProtectedWorkspace>
                  <CoursesPage />
                </ProtectedWorkspace>
              }
            />
            <Route
              path="/notes"
              element={
                <ProtectedWorkspace>
                  <StudyNotesPage />
                </ProtectedWorkspace>
              }
            />
            <Route
              path="/quizzes"
              element={
                <ProtectedWorkspace>
                  <QuizzesPage />
                </ProtectedWorkspace>
              }
            />
            <Route
              path="/flashcards"
              element={
                <ProtectedWorkspace>
                  <FlashcardsPage />
                </ProtectedWorkspace>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedWorkspace>
                  <AnalyticsPage />
                </ProtectedWorkspace>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedWorkspace>
                  <SettingsPage />
                </ProtectedWorkspace>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedWorkspace>
                  <AdminPage />
                </ProtectedWorkspace>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}
