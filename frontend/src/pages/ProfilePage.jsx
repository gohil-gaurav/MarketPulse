import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, LogOut } from 'lucide-react';
import { StatusBadge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Input } from '@/components/common/Input';
import { PasswordInput } from '@/components/common/PasswordInput';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import * as authService from '@/services/authService';
import { extractApiError } from '@/utils/apiError';
import { getUtf8ByteLength } from '@/utils/authSession';
import { hasLengthBetween, isRequired, validateFields } from '@/utils/validators';

export function ProfilePage() {
  const { user, setUser, clearSession, logoutAll } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  // Profile form state
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [profileErrors, setProfileErrors] = useState({});
  const [profileSubmitError, setProfileSubmitError] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Password form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordSubmitError, setPasswordSubmitError] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  // Sign out all devices confirmation
  const [logoutAllOpen, setLogoutAllOpen] = useState(false);
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);

  async function handleProfileSubmit(e) {
    e.preventDefault();
    if (isSavingProfile) return;

    const errors = validateFields({
      name: () => {
        if (!isRequired(name)) return 'Full name is required.';
        if (!hasLengthBetween(name, 2, 100)) return 'Name must be 2 to 100 characters.';
        return '';
      },
      phone: () => (phone.trim().length > 20 ? 'Phone must not exceed 20 characters.' : ''),
    });

    setProfileErrors(errors);
    setProfileSubmitError('');
    if (Object.keys(errors).length > 0) return;

    setIsSavingProfile(true);
    try {
      const updatedUser = await authService.updateOwnProfile({
        name: name.trim(),
        phone: phone.trim(),
      });
      setUser(updatedUser);
      addToast({
        title: 'Profile updated',
        description: 'Your personal details have been saved.',
        tone: 'success',
      });
    } catch (err) {
      setProfileSubmitError(extractApiError(err, 'Failed to update profile.').message);
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(e) {
    e.preventDefault();
    if (isSavingPassword) return;

    const errors = validateFields({
      currentPassword: () => (!currentPassword ? 'Current password is required.' : ''),
      newPassword: () => {
        if (!newPassword || newPassword.length < 8) {
          return 'New password must be at least 8 characters.';
        }
        if (newPassword.trim().length === 0) {
          return 'New password cannot consist only of spaces.';
        }
        if (getUtf8ByteLength(newPassword) > 72) {
          return 'New password must not exceed 72 UTF-8 bytes.';
        }
        if (newPassword === currentPassword) {
          return 'New password must differ from your current password.';
        }
        return '';
      },
      confirmNewPassword: () => {
        if (confirmNewPassword !== newPassword) return 'Passwords do not match.';
        return '';
      },
    });

    setPasswordErrors(errors);
    setPasswordSubmitError('');
    if (Object.keys(errors).length > 0) return;

    setIsSavingPassword(true);
    try {
      await authService.changeOwnPassword({
        currentPassword,
        newPassword,
      });
      clearSession();
      addToast({
        title: 'Password updated',
        description: 'All sessions were signed out. Please sign in with your new password.',
        tone: 'success',
      });
      navigate('/login', { replace: true });
    } catch (err) {
      setPasswordSubmitError(extractApiError(err, 'Failed to update password.').message);
    } finally {
      setIsSavingPassword(false);
    }
  }

  async function handleConfirmLogoutAll() {
    if (isLoggingOutAll) return;
    setIsLoggingOutAll(true);
    try {
      await logoutAll();
      addToast({
        title: 'Signed out everywhere',
        description: 'All active sessions on all devices have been revoked.',
        tone: 'info',
      });
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOutAll(false);
      setLogoutAllOpen(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-xs text-[var(--mp-text-secondary)]">Workspace / Profile</p>
        <h1 className="mt-0.5 text-2xl font-semibold tracking-[-0.02em] text-[var(--mp-text-primary)]">
          My profile
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Personal details</CardTitle>
            <CardDescription>
              You may edit your display name and phone. Email, role, and account status are
              Admin-controlled.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleProfileSubmit} noValidate className="flex flex-col gap-4">
              {profileSubmitError && (
                <ErrorAlert title="Unable to save profile" message={profileSubmitError} />
              )}

              <Input
                label="Full name"
                required
                disabled={isSavingProfile}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (profileErrors.name) setProfileErrors((p) => ({ ...p, name: '' }));
                }}
                error={profileErrors.name}
              />

              <Input
                label="Phone"
                type="tel"
                disabled={isSavingProfile}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (profileErrors.phone) setProfileErrors((p) => ({ ...p, phone: '' }));
                }}
                error={profileErrors.phone}
              />

              <div className="flex flex-col gap-3 rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[var(--mp-text-secondary)]">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Login email (Admin-only)</span>
                  </span>
                  <span className="font-medium text-[var(--mp-text-primary)]">{user?.email}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--mp-text-secondary)]">Assigned role</span>
                  <span className="font-medium text-[var(--mp-text-primary)]">{user?.role}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--mp-text-secondary)]">Account status</span>
                  <StatusBadge
                    status={user?.isActive ? 'Active' : 'Inactive'}
                    tone={user?.isActive ? 'success' : 'danger'}
                  />
                </div>
                {user?.role === 'Sales Representative' && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--mp-text-secondary)]">Team manager</span>
                    <span className="font-medium text-[var(--mp-text-primary)]">
                      {user?.manager?.name || 'Unassigned'}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <Button type="submit" isLoading={isSavingProfile} loadingText="Saving...">
                  Save profile
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Security & password</CardTitle>
            <CardDescription>
              Updating your password revokes all active sessions across all devices and requires
              re-authentication.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <form onSubmit={handlePasswordSubmit} noValidate className="flex flex-col gap-3.5">
              {passwordSubmitError && (
                <ErrorAlert title="Password update failed" message={passwordSubmitError} />
              )}

              <PasswordInput
                label="Current password"
                autoComplete="current-password"
                required
                disabled={isSavingPassword}
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  if (passwordErrors.currentPassword) {
                    setPasswordErrors((p) => ({ ...p, currentPassword: '' }));
                  }
                }}
                error={passwordErrors.currentPassword}
              />

              <PasswordInput
                label="New password"
                autoComplete="new-password"
                hint="8 to 72 UTF-8 bytes; must differ from current password."
                required
                disabled={isSavingPassword}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (passwordErrors.newPassword) {
                    setPasswordErrors((p) => ({ ...p, newPassword: '' }));
                  }
                }}
                error={passwordErrors.newPassword}
              />

              <PasswordInput
                label="Confirm new password"
                autoComplete="new-password"
                required
                disabled={isSavingPassword}
                value={confirmNewPassword}
                onChange={(e) => {
                  setConfirmNewPassword(e.target.value);
                  if (passwordErrors.confirmNewPassword) {
                    setPasswordErrors((p) => ({ ...p, confirmNewPassword: '' }));
                  }
                }}
                error={passwordErrors.confirmNewPassword}
              />

              <div className="flex justify-end pt-1">
                <Button type="submit" isLoading={isSavingPassword} loadingText="Updating...">
                  Update password
                </Button>
              </div>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--mp-border)] pt-4">
              <div>
                <p className="text-xs font-medium text-[var(--mp-text-primary)]">
                  Active sessions
                </p>
                <p className="text-xs text-[var(--mp-text-secondary)]">
                  Immediately revoke every active Bearer session for your account.
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setLogoutAllOpen(true)}>
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign out all devices</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={logoutAllOpen}
        onOpenChange={setLogoutAllOpen}
        title="Sign out from all devices?"
        description="This immediately revokes all active sessions including your current tab and returns you to the login screen."
        confirmLabel="Sign out all devices"
        isLoading={isLoggingOutAll}
        onConfirm={handleConfirmLogoutAll}
      />
    </div>
  );
}

export default ProfilePage;
