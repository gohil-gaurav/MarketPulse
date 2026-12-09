import { useEffect, useState } from 'react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { listCompanies } from '@/services/companyService';
import { createContact, updateContact } from '@/services/contactService';
import { extractApiError } from '@/utils/apiError';
import { isValidEmail } from '@/utils/validators';

const INITIAL_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  designation: '',
  companyId: '',
};

export function ContactFormModal({
  open,
  onClose,
  contact = null,
  lockedCompany = null,
  onSaved,
}) {
  const isEdit = Boolean(contact);
  const { user } = useAuth();
  const { addToast } = useToast();
  const isSalesRep = user?.role === 'Sales Representative';

  const [form, setForm] = useState(INITIAL_FORM);
  const [companies, setCompanies] = useState([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    let active = true;

    async function init() {
      await Promise.resolve();
      if (!active) return;
      setError('');

      if (contact) {
        setForm({
          firstName: contact.firstName || '',
          lastName: contact.lastName || '',
          email: contact.email || '',
          phone: contact.phone || '',
          designation: contact.designation || '',
          companyId: contact.companyId || lockedCompany?.id || '',
        });
      } else {
        setForm({
          ...INITIAL_FORM,
          companyId: lockedCompany?.id || '',
        });
      }

      if (!lockedCompany) {
        setLoadingCompanies(true);
        try {
          const data = await listCompanies({ limit: 50, sortBy: 'createdAt', sortOrder: 'desc' });
          if (active) {
            setCompanies(data.companies || []);
          }
        } catch {
          if (active) setCompanies([]);
        } finally {
          if (active) setLoadingCompanies(false);
        }
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [open, contact, lockedCompany]);

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError('');

    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.trim();
    const designation = form.designation.trim();
    const companyId = lockedCompany?.id || form.companyId;

    if (!firstName) return setError('First name is required.');
    if (!lastName) return setError('Last name is required.');
    if (!email || !isValidEmail(email)) return setError('Please enter a valid email address.');
    if (phone.length < 5 || phone.length > 20) {
      return setError('Phone number must be between 5 and 20 characters.');
    }
    if (designation.length < 2) {
      return setError('Designation must be at least 2 characters.');
    }
    if (!companyId) return setError('Please select an associated company.');

    setSubmitting(true);
    try {
      if (isEdit) {
        const payload = {
          firstName,
          lastName,
          email,
          phone,
          designation,
        };
        if (!isSalesRep && !lockedCompany && companyId !== contact.companyId) {
          payload.companyId = companyId;
        }
        await updateContact(contact.id, payload);
        addToast({
          title: 'Contact updated',
          description: `${firstName} ${lastName} has been updated.`,
          tone: 'success',
        });
      } else {
        await createContact({
          firstName,
          lastName,
          email,
          phone,
          designation,
          companyId,
        });
        addToast({
          title: 'Contact created',
          description: `${firstName} ${lastName} has been added.`,
          tone: 'success',
        });
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Unable to save contact.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const companyLocked = Boolean(lockedCompany) || (isEdit && isSalesRep);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="520px"
      title={isEdit ? 'Edit Contact' : 'Create Contact'}
      description={
        isEdit
          ? 'Update stakeholder details and contact information.'
          : 'Add a new decision-maker or stakeholder linked to an authorized company.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <ErrorAlert title="Validation error" message={error} />}

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="First Name"
            value={form.firstName}
            onChange={handleChange('firstName')}
            placeholder="e.g., Aarav"
            required
            disabled={submitting}
          />
          <Input
            label="Last Name"
            value={form.lastName}
            onChange={handleChange('lastName')}
            placeholder="e.g., Mehta"
            required
            disabled={submitting}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={handleChange('email')}
            placeholder="aarav@company.in"
            required
            disabled={submitting}
          />
          <Input
            label="Phone"
            value={form.phone}
            onChange={handleChange('phone')}
            placeholder="+91 98200 11223"
            required
            disabled={submitting}
          />
        </div>

        <Input
          label="Designation"
          value={form.designation}
          onChange={handleChange('designation')}
          placeholder="e.g., Head of Operations"
          required
          disabled={submitting}
        />

        {lockedCompany ? (
          <Input
            label="Associated Company"
            value={lockedCompany.name}
            disabled
            hint="Linked to the current company."
          />
        ) : (
          <Select
            label="Associated Company"
            value={form.companyId}
            onChange={handleChange('companyId')}
            required
            disabled={submitting || loadingCompanies || companyLocked}
            hint={
              isEdit && isSalesRep
                ? 'Company association cannot be changed by Sales Representatives.'
                : loadingCompanies
                  ? 'Loading authorized companies...'
                  : undefined
            }
          >
            <option value="">Select a company</option>
            {companies.map((c) => (
              <option key={c._id || c.id} value={c._id || c.id}>
                {c.name} ({c.industry})
              </option>
            ))}
          </Select>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={submitting} loadingText="Saving...">
            {isEdit ? 'Save Changes' : 'Create Contact'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
