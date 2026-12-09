import { useEffect, useState } from 'react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Select } from '@/components/common/Select';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { assignCompany } from '@/services/companyService';
import { listTeamReps } from '@/services/userService';
import { extractApiError } from '@/utils/apiError';

export function AssignRepDialog({ open, onClose, company, onAssigned }) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const isAdmin = user?.role === 'Admin';

  const [reps, setReps] = useState([]);
  const [selectedRepId, setSelectedRepId] = useState('');
  const [loadingReps, setLoadingReps] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !company) return undefined;
    let active = true;
    async function init() {
      await Promise.resolve();
      if (!active) return;
      setError('');
      setSelectedRepId(company.assignedTo?._id || '');
      setLoadingReps(true);
      try {
        const data = await listTeamReps();
        if (active) setReps(data || []);
      } catch (err) {
        if (active) setError(extractApiError(err, 'Unable to load eligible representatives.').message);
      } finally {
        if (active) setLoadingReps(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [open, company]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!company) return;
    setError('');

    if (!isAdmin && !selectedRepId) {
      setError('Please select an active Sales Representative from your team.');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await assignCompany(company._id, selectedRepId || null);
      addToast({
        title: 'Assignment updated',
        description: updated.assignedTo
          ? `${company.name} assigned to ${updated.assignedTo.name}.`
          : `${company.name} is now unassigned.`,
        variant: 'success',
      });
      onAssigned?.(updated);
      onClose?.();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update company assignment.').message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      maxWidth="440px"
      title="Assign Representative"
      description={
        company
          ? `Select an active Sales Representative to manage ${company.name}. Reassignment takes effect immediately.`
          : ''
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="assign-rep-form" loading={submitting} disabled={loadingReps}>
            Save Assignment
          </Button>
        </>
      }
    >
      <form id="assign-rep-form" onSubmit={handleSubmit} className="space-y-4">
        <ErrorAlert message={error} />
        <Select
          id="assign-rep-select"
          label="Sales Representative"
          value={selectedRepId}
          onChange={(e) => setSelectedRepId(e.target.value)}
          disabled={loadingReps}
        >
          {isAdmin ? (
            <option value="">Unassigned</option>
          ) : (
            <option value="">Select a team representative...</option>
          )}
          {reps.map((rep) => (
            <option key={rep._id} value={rep._id}>
              {rep.name} ({rep.email})
            </option>
          ))}
        </Select>
      </form>
    </Dialog>
  );
}

export default AssignRepDialog;
