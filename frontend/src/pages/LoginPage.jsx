import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Input } from '@/components/common/Input';
import { PasswordInput } from '@/components/common/PasswordInput';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { extractApiError } from '@/utils/apiError';
import { isRequired, isValidEmail, validateFields } from '@/utils/validators';

function getSafeRedirectPath(locationState) {
  const fromPath = locationState?.from?.pathname;
  if (typeof fromPath === 'string' && fromPath.startsWith('/') && !fromPath.startsWith('//')) {
    return `${fromPath}${locationState?.from?.search || ''}`;
  }
  return '/dashboard';
}

export function LoginPage() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;

    const errors = validateFields({
      email: () => {
        if (!isRequired(email)) return 'Work email is required.';
        if (!isValidEmail(email)) return 'Enter a valid email address.';
        return '';
      },
      password: () => (!password ? 'Password is required.' : ''),
    });

    setFieldErrors(errors);
    setSubmitError('');
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      const user = await login({ email: email.trim().toLowerCase(), password });
      addToast({
        title: `Welcome back, ${user.name}`,
        description: `Signed in as ${user.role}.`,
        tone: 'success',
      });
      navigate(getSafeRedirectPath(location.state), { replace: true });
    } catch (err) {
      const normalized = err.normalizedError || extractApiError(err, 'Unable to sign in.');
      setSubmitError(normalized.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sign in to MarketPulse</CardTitle>
        <CardDescription>Access your B2B sales and marketing intelligence workspace.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          {submitError && <ErrorAlert title="Sign-in failed" message={submitError} />}

          <Input
            label="Work email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            required
            disabled={isSubmitting}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
            }}
            error={fieldErrors.email}
          />

          <PasswordInput
            label="Password"
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            disabled={isSubmitting}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
            }}
            error={fieldErrors.password}
          />

          <Button type="submit" isLoading={isSubmitting} loadingText="Signing in..." className="w-full">
            Sign in
          </Button>

          <p className="pt-1 text-center text-xs text-[var(--mp-text-secondary)]">
            New Sales Representative?{' '}
            <Link
              to="/register"
              className="font-medium text-[var(--mp-text-primary)] underline underline-offset-4"
            >
              Create an account
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}

export default LoginPage;
