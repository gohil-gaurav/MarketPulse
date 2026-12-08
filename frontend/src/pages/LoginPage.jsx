import { useState } from 'react';
import { BriefcaseBusiness, Loader2, Megaphone, ShieldCheck, Users } from 'lucide-react';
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

const IS_DEMO_LOGIN_ENABLED =
  import.meta.env.DEV &&
  import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true' &&
  Boolean(import.meta.env.VITE_DEMO_PASSWORD);

const DEMO_ACCOUNTS = Object.freeze([
  {
    role: 'Admin',
    email: 'admin@marketpulse.example',
    description: 'Full system access.',
    Icon: ShieldCheck,
  },
  {
    role: 'Sales Manager',
    email: 'manager@marketpulse.example',
    description: 'Manage team and accounts.',
    Icon: Users,
  },
  {
    role: 'Sales Representative',
    email: 'sales@marketpulse.example',
    description: 'Access assigned accounts.',
    Icon: BriefcaseBusiness,
  },
  {
    role: 'Marketing Manager',
    email: 'marketing@marketpulse.example',
    description: 'Campaign and account intelligence.',
    Icon: Megaphone,
  },
]);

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
  const [activeDemoRole, setActiveDemoRole] = useState('');

  async function authenticateAndRedirect(credentials, { isDemo = false } = {}) {
    setIsSubmitting(true);
    try {
      const user = await login(credentials);
      addToast({
        title: `Welcome back, ${user.name}`,
        description: `Signed in as ${user.role}.`,
        tone: 'success',
      });
      navigate(getSafeRedirectPath(location.state), { replace: true });
    } catch (err) {
      const normalized = err.normalizedError || extractApiError(err, 'Unable to sign in.');
      if (isDemo && normalized.status === 401) {
        setSubmitError(
          'Demo account sign-in failed. Ensure demo accounts are seeded (npm run seed:demo) and local demo passwords match.',
        );
      } else {
        setSubmitError(normalized.message);
      }
    } finally {
      setIsSubmitting(false);
      setActiveDemoRole('');
    }
  }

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

    await authenticateAndRedirect({ email: email.trim().toLowerCase(), password });
  }

  async function handleDemoLogin(account) {
    if (!IS_DEMO_LOGIN_ENABLED || isSubmitting) return;
    const demoPassword = import.meta.env.VITE_DEMO_PASSWORD;
    if (!demoPassword) {
      setSubmitError('Development demo password is not configured.');
      return;
    }

    setFieldErrors({});
    setSubmitError('');
    setEmail(account.email);
    setActiveDemoRole(account.role);

    await authenticateAndRedirect(
      { email: account.email, password: demoPassword },
      { isDemo: true },
    );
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

        {IS_DEMO_LOGIN_ENABLED && (
          <section
            aria-labelledby="explore-demo-accounts-heading"
            className="mt-6 border-t border-[var(--mp-border)] pt-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2
                id="explore-demo-accounts-heading"
                className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--mp-text-secondary)]"
              >
                Explore demo accounts
              </h2>
              <span className="text-[11px] font-medium text-[var(--mp-text-muted-canvas)]">
                Dev only
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {DEMO_ACCOUNTS.map((account) => {
                const { Icon } = account;
                const isCardLoading = isSubmitting && activeDemoRole === account.role;
                return (
                  <button
                    key={account.role}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleDemoLogin(account)}
                    aria-busy={isCardLoading}
                    className="group flex flex-col items-start gap-1.5 rounded-[var(--r-md)] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] p-3 text-left transition-colors duration-150 hover:border-[var(--mp-border-strong)] hover:bg-[var(--mp-bg-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--mp-focus-ring)] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-[var(--r-sm)] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] text-[var(--mp-accent)] transition-colors group-hover:text-[var(--mp-text-primary)]">
                        {isCardLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} aria-hidden="true" />
                        ) : (
                          <Icon className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                        )}
                      </span>
                      {isCardLoading && (
                        <span className="text-[11px] font-medium text-[var(--mp-text-secondary)]">
                          Signing in…
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold leading-tight text-[var(--mp-text-primary)]">
                        {account.role}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[var(--mp-text-secondary)]">
                        {account.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </CardContent>
    </Card>
  );
}

export default LoginPage;
