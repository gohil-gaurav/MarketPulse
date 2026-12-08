import { Link, Navigate, Outlet } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card';

export function RoleRoute({ allowedRoles = [] }) {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="h-5 w-5 text-[var(--mp-danger-fg)]" aria-hidden="true" />
              <CardTitle>Access restricted (403)</CardTitle>
            </div>
            <CardDescription>
              Your current role ({user.role}) does not have permission to view this page.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between gap-3 text-xs text-[var(--mp-text-secondary)]">
            <p>
              If you believe you need access to this workspace area, contact your MarketPulse
              administrator.
            </p>
            <Button asChild variant="secondary" size="sm">
              <Link to="/dashboard">Back to Dashboard</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <Outlet />;
}

export default RoleRoute;
