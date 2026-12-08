import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Skeleton } from '@/components/common/Skeleton';

export function PublicOnlyRoute() {
  const { isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return (
      <div
        role="status"
        aria-label="Checking session"
        className="flex min-h-screen items-center justify-center bg-[var(--mp-bg-canvas)] p-6"
      >
        <div className="w-full max-w-sm space-y-3 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] p-6">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export default PublicOnlyRoute;
