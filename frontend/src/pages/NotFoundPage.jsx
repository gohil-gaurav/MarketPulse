import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card';
import { Button } from '@/components/common/Button';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--mp-bg-canvas)] px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>404 — Page not found</CardTitle>
          <CardDescription>
            The requested MarketPulse route does not exist.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-3">
          <Button asChild variant="primary" size="sm">
            <Link to="/dashboard">Go to Dashboard</Link>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link to="/login">Go to Login</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export default NotFoundPage;
