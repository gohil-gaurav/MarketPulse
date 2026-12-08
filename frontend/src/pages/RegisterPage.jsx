import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Input } from '@/components/common/Input';
import { PasswordInput } from '@/components/common/PasswordInput';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { extractApiError } from '@/utils/apiError';
import { getUtf8ByteLength } from '@/utils/authSession';
import { hasLengthBetween, isRequired, isValidEmail, validateFields } from '@/utils/validators';

export function RegisterPage() {
  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;

    const errors = validateFields({
      name: () => {
        if (!isRequired(name)) return 'Full name is required.';
        if (!hasLengthBetween(name, 2, 100)) return 'Name must be between 2 and 100 characters.';
        return '';
      },
      email: () => {
        if (!isRequired(email)) return 'Work email is required.';
        if (!isValidEmail(email)) return 'Enter a valid email address.';
        return '';
      },
      phone: () => {
        if (phone.trim().length > 20) return 'Phone number must not exceed 20 characters.';
        return '';
      },
      password: () => {
        if (!password || password.length < 8) return 'Password must be at least 8 characters.';
        if (password.trim().length === 0) return 'Password cannot consist only of spaces.';
        if (getUtf8ByteLength(password) > 72) return 'Password must not exceed 72 UTF-8 bytes.';
        return '';
      },
      confirmPassword: () => {
        if (confirmPassword !== password) return 'Passwords do not match.';
        return '';
      },
    });

    setFieldErrors(errors);
    setSubmitError('');
    if (Object.keys(errors).length > 0) return;

    setIsSubmitting(true);
    try {
      const user = await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        password,
      });
      addToast({
        title: 'Account created',
        description: `Registered as ${user.role}.`,
        tone: 'success',
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const normalized = err.normalizedError || extractApiError(err, 'Unable to create account.');
      setSubmitError(normalized.message);
      if (Array.isArray(normalized.details) && normalized.details.length > 0) {
        const mapped = {};
        for (const item of normalized.details) {
          if (item.field) mapped[item.field] = item.message;
        }
        setFieldErrors((prev) => ({ ...prev, ...mapped }));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Create Sales Rep account</CardTitle>
          <Badge tone="neutral">Sales Representative</Badge>
        </div>
        <CardDescription>
          Self-registration provisions Sales Representative accounts only. Privileged roles are
          assigned by an Admin.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
          {submitError && <ErrorAlert title="Registration failed" message={submitError} />}

          <Input
            label="Full name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Aarav Shah"
            required
            disabled={isSubmitting}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
            }}
            error={fieldErrors.name}
          />

          <Input
            label="Work email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="aarav@jewelerp.in"
            required
            disabled={isSubmitting}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
            }}
            error={fieldErrors.email}
          />

          <Input
            label="Phone (optional)"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+91 98765 43210"
            disabled={isSubmitting}
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: '' }));
            }}
            error={fieldErrors.phone}
          />

          <PasswordInput
            label="Password"
            name="password"
            autoComplete="new-password"
            placeholder="8 to 72 characters"
            hint="Minimum 8 characters, maximum 72 bytes."
            required
            disabled={isSubmitting}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
            }}
            error={fieldErrors.password}
          />

          <PasswordInput
            label="Confirm password"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Re-enter password"
            required
            disabled={isSubmitting}
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (fieldErrors.confirmPassword) {
                setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
              }
            }}
            error={fieldErrors.confirmPassword}
          />

          <Button
            type="submit"
            isLoading={isSubmitting}
            loadingText="Creating account..."
            className="mt-1 w-full"
          >
            Create account
          </Button>

          <p className="pt-1 text-center text-xs text-[var(--mp-text-secondary)]">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-medium text-[var(--mp-text-primary)] underline underline-offset-4"
            >
              Sign in
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}

export default RegisterPage;
