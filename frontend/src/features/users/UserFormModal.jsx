import { useState } from 'react';
import { Button } from '@/components/common/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/common/Dialog';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Input } from '@/components/common/Input';
import { PasswordInput } from '@/components/common/PasswordInput';
import { Select } from '@/components/common/Select';
import { getUtf8ByteLength } from '@/utils/authSession';
import { USER_ROLES } from '@/utils/constants';
import { hasLengthBetween, isRequired, isValidEmail, validateFields } from '@/utils/validators';

const ROLE_OPTIONS = USER_ROLES.map((role) => ({ label: role, value: role }));
const STATUS_OPTIONS = [
  { label: 'Active', value: 'true' },
  { label: 'Inactive', value: 'false' },
];

export function UserFormModal({
  open,
  onOpenChange,
  editingUser = null,
  salesManagers = [],
  onSubmit,
}) {
  const isEdit = Boolean(editingUser);

  const [name, setName] = useState(editingUser?.name || '');
  const [email, setEmail] = useState(editingUser?.email || '');
  const [phone, setPhone] = useState(editingUser?.phone || '');
  const [role, setRole] = useState(editingUser?.role || 'Sales Representative');
  const [managerId, setManagerId] = useState(editingUser?.managerId || 'none');
  const [isActive, setIsActive] = useState(
    editingUser ? String(Boolean(editingUser.isActive)) : 'true',
  );
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const managerOptions = [
    { label: 'Unassigned (No Sales Manager)', value: 'none' },
    ...salesManagers.map((mgr) => ({
      label: `${mgr.name} (${mgr.email})`,
      value: mgr._id,
    })),
  ];

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;

    const rules = {
      name: () => {
        if (!isRequired(name)) return 'Name is required.';
        if (!hasLengthBetween(name, 2, 100)) return 'Name must be 2 to 100 characters.';
        return '';
      },
      email: () => {
        if (!isRequired(email)) return 'Email is required.';
        if (!isValidEmail(email)) return 'Enter a valid email address.';
        return '';
      },
      phone: () => (phone.trim().length > 20 ? 'Phone must not exceed 20 characters.' : ''),
    };

    if (!isEdit) {
      rules.password = () => {
        if (!password || password.length < 8) return 'Password must be at least 8 characters.';
        if (password.trim().length === 0) return 'Password cannot consist only of spaces.';
        if (getUtf8ByteLength(password) > 72) return 'Password must not exceed 72 UTF-8 bytes.';
        return '';
      };
    }

    const errors = validateFields(rules);
    setFieldErrors(errors);
    setSubmitError('');
    if (Object.keys(errors).length > 0) return;

    const normalizedManagerId =
      role === 'Sales Representative' && managerId !== 'none' ? managerId : null;

    const payload = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      role,
      managerId: normalizedManagerId,
      isActive: isActive === 'true',
    };

    if (!isEdit) {
      payload.password = password;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(payload, editingUser);
      onOpenChange(false);
    } catch (err) {
      const normalized = err.normalizedError;
      setSubmitError(normalized?.message || err.message || 'Failed to save user.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={isEdit ? 'Edit staff user' : 'Create staff user'} maxWidth="520px">
        <DialogHeader className="shrink-0">
          <DialogTitle>{isEdit ? 'Edit staff user' : 'Create staff user'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? 'Changing role, email, manager, or status revokes all active sessions for this user.'
              : 'Provision a new MarketPulse staff account with an explicit role.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto pr-0.5">
          {submitError && <ErrorAlert title="Unable to save user" message={submitError} />}

          <Input
            label="Full name"
            required
            disabled={isSubmitting}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: '' }));
            }}
            error={fieldErrors.name}
          />

          <Input
            label="Email address"
            type="email"
            required
            disabled={isSubmitting}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: '' }));
            }}
            error={fieldErrors.email}
          />

          {!isEdit && (
            <PasswordInput
              label="Initial password"
              required
              hint="8 to 72 UTF-8 bytes."
              disabled={isSubmitting}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
              }}
              error={fieldErrors.password}
            />
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select
              label="Role"
              required
              disabled={isSubmitting}
              value={role}
              onValueChange={(nextRole) => {
                setRole(nextRole);
                if (nextRole !== 'Sales Representative') {
                  setManagerId('none');
                }
              }}
              options={ROLE_OPTIONS}
            />

            <Select
              label="Account status"
              required
              disabled={isSubmitting}
              value={isActive}
              onValueChange={setIsActive}
              options={STATUS_OPTIONS}
            />
          </div>

          {role === 'Sales Representative' && (
            <Select
              label="Assigned Sales Manager"
              disabled={isSubmitting}
              value={managerId}
              onValueChange={setManagerId}
              options={managerOptions}
            />
          )}

          <Input
            label="Phone"
            type="tel"
            disabled={isSubmitting}
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (fieldErrors.phone) setFieldErrors((p) => ({ ...p, phone: '' }));
            }}
            error={fieldErrors.phone}
          />

          <DialogFooter>
            <Button
              variant="secondary"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting} loadingText="Saving...">
              {isEdit ? 'Save changes' : 'Create user'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default UserFormModal;
