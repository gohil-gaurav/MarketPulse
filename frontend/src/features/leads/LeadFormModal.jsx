import { useEffect, useState } from 'react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { Textarea } from '@/components/common/Textarea';
import { getAllowedStageTransitions } from '@/features/leads/leadTransitions';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { listCompanies } from '@/services/companyService';
import { listContacts } from '@/services/contactService';
import { createLead, updateLead } from '@/services/leadService';
import { listTeamReps } from '@/services/userService';
import { extractApiError } from '@/utils/apiError';

const INITIAL_FORM = {
  title: '',
  companyId: '',
  contactId: '',
  assignedTo: '',
  estimatedValue: '',
  nextFollowUpAt: '',
  status: 'New',
  note: '',
};

const DECIMAL_PATTERN = /^\d+(?:\.\d{1,2})?$/;

function toDateInputValue(isoValue) {
  if (!isoValue) return '';
  const date = new Date(isoValue);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function LeadFormModal({
  open,
  onClose,
  lead = null,
  lockedCompany = null,
  onSaved,
}) {
  const isEdit = Boolean(lead);
  const { user } = useAuth();
  const { addToast } = useToast();
  const isSalesRep = user?.role === 'Sales Representative';
  const canAssignRep = user?.role === 'Admin' || user?.role === 'Sales Manager';

  const [form, setForm] = useState(INITIAL_FORM);
  const [companies, setCompanies] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [reps, setReps] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return undefined;
    let active = true;

    async function init() {
      await Promise.resolve();
      if (!active) return;
      setError('');

      if (lead) {
        setForm({
          title: lead.title || '',
          companyId: lead.companyId || lockedCompany?.id || '',
          contactId: lead.contactId || '',
          assignedTo: lead.assignedTo || '',
          estimatedValue: lead.estimatedValue != null ? String(lead.estimatedValue) : '0.00',
          nextFollowUpAt: toDateInputValue(lead.nextFollowUpAt),
          status: lead.status || 'New',
          note: '',
        });
      } else {
        setForm({
          ...INITIAL_FORM,
          companyId: lockedCompany?.id || '',
          assignedTo: isSalesRep ? user?.id || '' : '',
        });
      }

      if (!isEdit && !lockedCompany) {
        listCompanies({ limit: 50, sortBy: 'createdAt', sortOrder: 'desc' })
          .then((res) => {
            if (active) setCompanies(res.companies || []);
          })
          .catch(() => {
            if (active) setCompanies([]);
          });
      }

      if (!isEdit && canAssignRep) {
        listTeamReps()
          .then((list) => {
            if (active) setReps(list || []);
          })
          .catch(() => {
            if (active) setReps([]);
          });
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [open, lead, lockedCompany, isEdit, isSalesRep, canAssignRep, user?.id]);

  const activeCompanyId = isEdit
    ? lead.companyId
    : lockedCompany?.id || form.companyId;

  useEffect(() => {
    if (!open || !activeCompanyId) {
      let active = true;
      Promise.resolve().then(() => {
        if (active) setContacts([]);
      });
      return () => {
        active = false;
      };
    }

    let active = true;
    Promise.resolve().then(() => {
      if (active) setLoadingContacts(true);
    });
    listContacts({ companyId: activeCompanyId, limit: 50 })
      .then((res) => {
        if (!active) return;
        const list = res.contacts || [];
        setContacts(list);
        setForm((prev) => {
          const valid = list.some((c) => c.id === prev.contactId);
          return valid ? prev : { ...prev, contactId: '' };
        });
      })
      .catch(() => {
        if (active) setContacts([]);
      })
      .finally(() => {
        if (active) setLoadingContacts(false);
      });

    return () => {
      active = false;
    };
  }, [open, activeCompanyId]);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => {
      if (field === 'companyId') {
        return { ...prev, companyId: value, contactId: '' };
      }
      return { ...prev, [field]: value };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;
    setError('');

    const title = form.title.trim();
    if (title.length < 3) {
      return setError('Lead title must be at least 3 characters.');
    }
    if (!activeCompanyId) {
      return setError('Please select a company.');
    }
    if (!form.contactId) {
      return setError('Please select a contact associated with the company.');
    }
    const rawValue = form.estimatedValue.trim();
    if (!DECIMAL_PATTERN.test(rawValue)) {
      return setError('Estimated value must be a non-negative INR decimal (max 2 decimal places).');
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        const payload = {
          title,
          contactId: form.contactId,
          estimatedValue: rawValue,
          nextFollowUpAt: form.nextFollowUpAt ? form.nextFollowUpAt : null,
        };
        if (form.status !== lead.status) {
          payload.status = form.status;
        }
        await updateLead(lead.id, payload);
        addToast({
          title: 'Lead updated',
          description: `${title} has been updated.`,
          tone: 'success',
        });
      } else {
        if (canAssignRep && !form.assignedTo) {
          setSubmitting(false);
          return setError('Please assign an active Sales Representative.');
        }
        const payload = {
          title,
          companyId: activeCompanyId,
          contactId: form.contactId,
          estimatedValue: rawValue,
          nextFollowUpAt: form.nextFollowUpAt ? form.nextFollowUpAt : null,
        };
        if (canAssignRep) {
          payload.assignedTo = form.assignedTo;
        }
        if (form.note.trim()) {
          payload.note = form.note.trim();
        }
        await createLead(payload);
        addToast({
          title: 'Lead created',
          description: `${title} has been added to the pipeline.`,
          tone: 'success',
        });
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Unable to save lead.').message);
    } finally {
      setSubmitting(false);
    }
  };

  const allowedNextStages = isEdit
    ? [lead.status, ...getAllowedStageTransitions(lead.status, user?.role)]
    : ['New'];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="560px"
      title={isEdit ? 'Edit Lead' : 'Create Lead'}
      description={
        isEdit
          ? 'Update opportunity details, stage, or follow-up date.'
          : 'Create a sales opportunity linked to a company and contact.'
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <ErrorAlert title="Validation error" message={error} />}

        <Input
          label="Lead Title"
          value={form.title}
          onChange={handleChange('title')}
          placeholder="e.g., JewelERP Cloud Suite Rollout"
          required
          disabled={submitting}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          {isEdit || lockedCompany ? (
            <Input
              label="Company"
              value={isEdit ? lead.company?.name || 'Company' : lockedCompany.name}
              disabled
            />
          ) : (
            <Select
              label="Company"
              value={form.companyId}
              onChange={handleChange('companyId')}
              required
              disabled={submitting}
            >
              <option value="">Select a company</option>
              {companies.map((c) => (
                <option key={c._id || c.id} value={c._id || c.id}>
                  {c.name} ({c.industry})
                </option>
              ))}
            </Select>
          )}

          <Select
            label="Contact (same company only)"
            value={form.contactId}
            onChange={handleChange('contactId')}
            required
            disabled={submitting || !activeCompanyId || loadingContacts}
            hint={
              !activeCompanyId
                ? 'Select a company first.'
                : loadingContacts
                  ? 'Loading contacts...'
                  : contacts.length === 0
                    ? 'No contacts for this company.'
                    : undefined
            }
          >
            <option value="">Select a contact</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName} — {c.designation}
              </option>
            ))}
          </Select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Estimated Value (INR)"
            value={form.estimatedValue}
            onChange={handleChange('estimatedValue')}
            placeholder="e.g., 450000.00"
            required
            disabled={submitting}
          />
          <Input
            label="Next Follow-Up Date"
            type="date"
            value={form.nextFollowUpAt}
            onChange={handleChange('nextFollowUpAt')}
            disabled={submitting}
          />
        </div>

        {!isEdit && canAssignRep && (
          <Select
            label="Assign Sales Representative"
            value={form.assignedTo}
            onChange={handleChange('assignedTo')}
            required
            disabled={submitting}
          >
            <option value="">Select a representative</option>
            {reps.map((r) => (
              <option key={r.id || r._id} value={r.id || r._id}>
                {r.name} ({r.email})
              </option>
            ))}
          </Select>
        )}

        {isEdit && (
          <Select
            label="Stage"
            value={form.status}
            onChange={handleChange('status')}
            disabled={submitting || allowedNextStages.length <= 1}
          >
            {allowedNextStages.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </Select>
        )}

        {!isEdit && (
          <Textarea
            label="Initial Note (optional)"
            value={form.note}
            onChange={handleChange('note')}
            rows={2}
            placeholder="Context or next steps..."
            disabled={submitting}
          />
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={submitting} loadingText="Saving...">
            {isEdit ? 'Save Changes' : 'Create Lead'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
