import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';

export function LoginPage() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Sign in to MarketPulse</CardTitle>
          <Badge tone="neutral">Phase 05 (MP-019)</Badge>
        </div>
        <CardDescription>
          Staff authentication form and Bearer JWT session storage will be implemented in MP-019.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-xs text-[var(--mp-text-secondary)]">
        <p>
          Placeholder route for staff login (`POST /api/auth/login`). No authentication state or
          credentials are active in Phase 04.
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <Link
            to="/register"
            className="font-medium text-[var(--mp-text-primary)] underline underline-offset-4"
          >
            Go to Register
          </Link>
          <Link
            to="/dashboard"
            className="font-medium text-[var(--mp-text-primary)] underline underline-offset-4"
          >
            Preview Workspace Shell
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default LoginPage;
