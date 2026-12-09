import { useEffect, useState } from 'react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { convertEnquiryToLead } from '@/services/activityService';
import { listTeamReps } from '@/services/userService';
import { extractApiError } from '@/utils/apiError';

export function ConvertEnquiryModal({ open, onClose, activity, company, contacts = [], onConverted }) {
  const { user } = useAuth();
  const { addToast } = useToast();

  const canAssignOthers = user?.role === 'Admin' || user?.role === 'Sales Manager';
  const defaultName = activity?.metadata?.enquiryName || company?.name || 'Website Visitor';

  const [title, setTitle] = useState(() => `Website Enquiry — ${defaultName}`.slice(0, 150));
  const [contactId, setContactId] = useState(() => contacts[0]?.id || '');
  const [assignedTo, setAssignedTo] = useState(() =>
    canAssignOthers ? company?.assignedTo || '' : user?.id || '',
  );
  const [estimatedValue, setEstimatedValue] = useState('0.00');
  const [reps, setReps] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !canAssignOthers) return;
    let active = true;
    listTeamReps()
      .then((list) => {
        if (!active) return;
        setReps(list || []);
        if (!company?.assignedTo && list?.length > 0) {
          setAssignedTo((prev) => prev || list[0].id || list[0]._id || '');
        }
      })
      .catch(() => {
        if (active) setReps([]);
      });
    return () => {
      active = false;
    };
  }, [open, canAssignOthers, company]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting || !activity) return;

    if (!contactId) {
      setError('Select a company contact before converting this enquiry to a lead.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const payload = {
        title: title.trim(),
        contactId,
        estimatedValue: estimatedValue.trim() || '0.00',
      };
      if (canAssignOthers && assignedTo) {
        payload.assignedTo = assignedTo;
      }

      const lead = await convertEnquiryToLead(activity.id, payload);
      addToast({
        title: 'Enquiry converted',
        description: `Lead "${lead.title}" created from website enquiry.`,
        tone: 'success',
      });
      onConverted?.(lead, activity.id);
      onClose();
    } catch (err) {
      setError(extractApiError(err, 'Unable to convert enquiry to lead.').message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="520px"
      title="Convert Website Enquiry to Lead"
      description="Create a sales lead linked to this Contact Form Submission activity."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <ErrorAlert title="Conversion failed" message={error} />}

        {contacts.length === 0 && (
          <ErrorAlert
            title="No company contacts found"
            message="Add a contact on the Contacts tab for this company before converting this enquiry."
          />
        )}

        <Input
          label="Lead Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          minLength={3}
          maxLength={150}
        />

        <Select
          label="Primary Contact"
          value={contactId}
          onChange={(e) => setContactId(e.target.value)}
          required
        >
          <option value="">Select a contact...</option>
          {contacts.map((c) => (
            <option key={c.id} value={c.id}>
              {c.fullName} ({c.email})
            </option>
          ))}
        </Select>

        {canAssignOthers && (
          <Select
            label="Assign Sales Representative"
            value={assignedTo}
            onChange={(e) => setAssignedTo(e.target.value)}
            required
          >
            <option value="">Select a representative...</option>
            {reps.map((r) => (
              <option key={r.id || r._id} value={r.id || r._id}>
                {r.name}
              </option>
            ))}
          </Select>
        )}

        <Input
          label="Estimated Opportunity Value (INR)"
          value={estimatedValue}
          onChange={(e) => setEstimatedValue(e.target.value)}
          placeholder="0.00"
          required
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={submitting} disabled={contacts.length === 0}>
            Create Lead
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export default ConvertEnquiryModal;
