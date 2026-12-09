import { useEffect, useState } from 'react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { useToast } from '@/hooks/useToast';
import { createCompany, updateCompany } from '@/services/companyService';
import { listTeamReps } from '@/services/userService';
import { extractApiError } from '@/utils/apiError';
import { COMPANY_SIZES, COMPANY_STATUSES } from '@/utils/constants';

const INITIAL_FORM = {
  name: '',
  website: '',
  industry: '',
  location: '',
  employeeCount: '',
  annualRevenue: '',
  size: 'Medium',
  status: 'Prospect',
  assignedTo: '',
};

const DECIMAL_PATTERN = /^\d+(?:\.\d{1,2})?$/;

export function CompanyFormModal({
  open,
  onClose,
  company = null,
  onSaved,
}) {
  const isEdit = Boolean(company);
  const { addToast } = useToast();
  const [form, setForm] = useState(INITIAL_FORM);
  const [reps, setReps] = useState([]);
  const [loadingReps, setLoadingReps] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    async function init() {
      await Promise.resolve();
      if (!active) return;
      setError('');
      if (company) {
        setForm({
          name: company.name || '',
          website: company.website || '',
          industry: company.industry || '',
          location: company.location || '',
          employeeCount: company.employeeCount != null ? String(company.employeeCount) : '',
          annualRevenue: company.annualRevenue != null ? String(company.annualRevenue) : '',
          size: company.size || 'Medium',
          status: company.status || 'Prospect',
          assignedTo: company.assignedTo?._id || '',
        });
      } else {
        setForm(INITIAL_FORM);
        setLoadingReps(true);
        try {
          const data = await listTeamReps();
          if (active) setReps(data || []);
        } catch {
          if (active) setReps([]);
        } finally {
          if (active) setLoadingReps(false);
        }
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [open, company]);

  function handleChange(field) {
    return (e) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const trimmedName = form.name.trim();
    const trimmedWebsite = form.website.trim();
    const trimmedIndustry = form.industry.trim();
    const trimmedLocation = form.location.trim();
    const empCount = Number.parseInt(form.employeeCount, 10);
    const revStr = form.annualRevenue.trim();

    if (trimmedName.length < 2) {
      setError('Company name must be at least 2 characters.');
      return;
    }
    if (trimmedWebsite && !/^https?:\/\/.+/i.test(trimmedWebsite)) {
      setError('Website must start with http:// or https:// when provided.');
      return;
    }
    if (trimmedIndustry.length < 2) {
      setError('Industry must be at least 2 characters.');
      return;
    }
    if (trimmedLocation.length < 2) {
      setError('Location must be at least 2 characters.');
      return;
    }
    if (!Number.isInteger(empCount) || empCount < 1) {
      setError('Employee count must be a positive integer.');
      return;
    }
    if (!DECIMAL_PATTERN.test(revStr)) {
      setError('Annual revenue must be a non-negative INR decimal (up to 2 decimal places).');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: trimmedName,
        website: trimmedWebsite,
        industry: trimmedIndustry,
        location: trimmedLocation,
        employeeCount: empCount,
        annualRevenue: revStr,
        size: form.size,
        status: form.status,
      };

      if (!isEdit) {
        payload.assignedTo = form.assignedTo ? form.assignedTo : null;
        await createCompany(payload);
        addToast({ title: 'Company created', description: `${trimmedName} was added.`, variant: 'success' });
      } else {
        await updateCompany(company._id, payload);
        addToast({ title: 'Company updated', description: `${trimmedName} was updated.`, variant: 'success' });
      }

      onSaved?.();
      onClose?.();
    } catch (err) {
      setError(extractApiError(err, 'Unable to save company.').message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      maxWidth="640px"
      title={isEdit ? 'Edit Company' : 'Add Company'}
      description={
        isEdit
          ? 'Update company profile details. Intent score and representative assignment are managed separately.'
          : 'Create a new B2B company account. Intent score starts at 0 and updates automatically from website activity.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="company-form" loading={submitting}>
            {isEdit ? 'Save Changes' : 'Create Company'}
          </Button>
        </>
      }
    >
      <form id="company-form" onSubmit={handleSubmit} className="space-y-4">
        <ErrorAlert message={error} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="company-name"
            label="Company Name *"
            value={form.name}
            onChange={handleChange('name')}
            placeholder="Aurora Jewels Pvt Ltd"
            required
          />
          <Input
            id="company-website"
            label="Website"
            value={form.website}
            onChange={handleChange('website')}
            placeholder="https://aurorajewels.example"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="company-industry"
            label="Industry *"
            value={form.industry}
            onChange={handleChange('industry')}
            placeholder="Jewellery"
            required
          />
          <Input
            id="company-location"
            label="Location *"
            value={form.location}
            onChange={handleChange('location')}
            placeholder="Mumbai"
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="company-employees"
            label="Employee Count *"
            type="number"
            min="1"
            step="1"
            value={form.employeeCount}
            onChange={handleChange('employeeCount')}
            placeholder="240"
            required
          />
          <Input
            id="company-revenue"
            label="Annual Revenue (INR) *"
            value={form.annualRevenue}
            onChange={handleChange('annualRevenue')}
            placeholder="4500000.00"
            hint="Non-negative INR amount (max 2 decimals)"
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select id="company-size" label="Company Size *" value={form.size} onChange={handleChange('size')}>
            {COMPANY_SIZES.map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </Select>

          <Select id="company-status" label="Status *" value={form.status} onChange={handleChange('status')}>
            {COMPANY_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </Select>
        </div>

        {!isEdit && (
          <Select
            id="company-assignee"
            label="Assigned Representative (Optional)"
            value={form.assignedTo}
            onChange={handleChange('assignedTo')}
            disabled={loadingReps}
            hint={loadingReps ? 'Loading eligible representatives...' : 'Only active Sales Representatives in your scope are listed.'}
          >
            <option value="">Unassigned</option>
            {reps.map((rep) => (
              <option key={rep._id} value={rep._id}>
                {rep.name} ({rep.email})
              </option>
            ))}
          </Select>
        )}
      </form>
    </Dialog>
  );
}

export default CompanyFormModal;
