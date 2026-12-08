import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';

export function RegisterPage() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Create Sales Rep account</CardTitle>
          <Badge tone="neutral">Phase 05 (MP-019)</Badge>
        </div>
        <CardDescription>
          Public registration creates Sales Representative accounts only (DEC-014).
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 text-xs text-[var(--mp-text-secondary)]">
        <p>
          Placeholder route for public registration (`POST /api/auth/register`). Form submission and
          session bootstrap will be implemented in MP-019.
        </p>
        <div className="pt-2">
          <Link
            to="/login"
            className="font-medium text-[var(--mp-text-primary)] underline underline-offset-4"
          >
            Back to Sign in
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default RegisterPage;
