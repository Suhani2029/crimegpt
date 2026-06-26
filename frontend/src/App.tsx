import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import AuthLayout from './components/layouts/AuthLayout';
import MainLayout from './components/layouts/MainLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CasesList from './pages/CasesList';
import CaseDetails from './pages/CaseDetails';

const AppContent: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  
  // Custom manual routing state
  // Supported pages: 'dashboard', 'cases', 'login', 'register', 'case-details-[id]'
  const [currentPage, setCurrentPage] = useState<string>('dashboard');

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-3">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-muted-foreground font-medium">Securing connection to Indian Police node...</p>
      </div>
    );
  }

  // Auth Flow Router (Unauthenticated)
  if (!isAuthenticated) {
    if (currentPage === 'register') {
      return (
        <AuthLayout>
          <Register onNavigate={setCurrentPage} />
        </AuthLayout>
      );
    }
    // Default fallback to login
    return (
      <AuthLayout>
        <Login onNavigate={setCurrentPage} />
      </AuthLayout>
    );
  }

  // Dashboard Router (Authenticated)
  // Ensure that if the current page is login/register, we default back to dashboard
  const activePage = (currentPage === 'login' || currentPage === 'register') ? 'dashboard' : currentPage;

  return (
    <MainLayout activeTab={activePage} onTabChange={setCurrentPage}>
      {activePage === 'dashboard' && (
        <Dashboard onNavigate={setCurrentPage} />
      )}
      
      {activePage === 'cases' && (
        <CasesList onNavigate={setCurrentPage} />
      )}

      {activePage.startsWith('case-details-') && (
        <CaseDetails 
          caseId={parseInt(activePage.split('-').pop() || '0')}
          onBack={() => setCurrentPage('cases')}
          onNavigate={setCurrentPage}
        />
      )}
    </MainLayout>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
