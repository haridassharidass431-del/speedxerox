import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAdminAuth } from '../hooks/useAdminAuth';
import { LoadingSpinner } from './FeedbackStates';

export function ProtectedAdminRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, checking } = useAdminAuth();
  const location = useLocation();

  if (checking) {
    return (
      <div className="min-h-screen bg-[#F7F6FB] flex items-center justify-center">
        <LoadingSpinner label="Verifying admin session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
}
