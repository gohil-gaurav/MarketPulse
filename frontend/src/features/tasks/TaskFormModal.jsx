import { useEffect, useState } from 'react';
import { Button } from '@/components/common/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/common/Dialog';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { useAuth } from '@/hooks/useAuth';
import { listCompanies } from '@/services/companyService';
import { listLeads } from '@/services/leadService';
import { createTask, updateTask } from '@/services/taskService';
import { listTeamReps, listUsers } from '@/services/userService';

function toLocalDateTimeInput(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function TaskFormModal({
  open,
  onClose,
  onSaved,
  task = null,
  initialCompanyId = '',
  initialLeadId = '',
}) {
  const { user } = useAuth();
  const isEdit = Boolean(task);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [leadId, setLeadId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState('Pending');

  const [companies, setCompanies] = useState([]);
  const [leads, setLeads] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;

    Promise.resolve().then(() => {
      setError('');
      if (task) {
        setTitle(task.title || '');
        setDescription(task.description || '');
        setAssignedTo(task.assignedTo?.id || task.assignedTo || user?.id || '');
        setCompanyId(task.companyId?.id || task.companyId || '');
        setLeadId(task.leadId?.id || task.leadId || '');
        setDueDate(toLocalDateTimeInput(task.dueDate));
        setStatus(task.status || 'Pending');
      } else {
        const defaultDue = new Date(Date.now() + 24 * 3_600_000);
        setTitle('');
        setDescription('');
        setAssignedTo(user?.id || '');
        setCompanyId(initialCompanyId || '');
        setLeadId(initialLeadId || '');
        setDueDate(toLocalDateTimeInput(defaultDue.toISOString()));
        setStatus('Pending');
      }
    });

    let cancelled = false;
    async function loadOptions() {
      try {
        const [compRes, leadRes] = await Promise.all([
          listCompanies({ limit: 50 }),
          listLeads({ limit: 50 }),
        ]);

        if (!cancelled) {
          setCompanies(compRes?.data?.companies || []);
          setLeads(leadRes?.data?.leads || []);
        }

        if (user?.role === 'Admin') {
          const usersRes = await listUsers({ limit: 50, isActive: 'true' });
          const eligible = (usersRes?.data?.users || []).filter((u) =>
            ['Admin', 'Sales Manager', 'Sales Representative'].includes(u.role),
          );
          if (!cancelled) setAssignees(eligible);
        } else if (user?.role === 'Sales Manager') {
          const repsRes = await listTeamReps();
          const team = repsRes?.data?.users || [];
          const selfOption = { id: user.id, name: `${user.name} (You)`, role: user.role };
          if (!cancelled) {
            setAssignees([selfOption, ...team.filter((r) => r.isActive)]);
          }
        } else if (user) {
          if (!cancelled) {
            setAssignees([{ id: user.id, name: `${user.name} (You)`, role: user.role }]);
          }
        }
      } catch {
        // Non-fatal: user can still submit prefilled IDs
      }
    }

    void loadOptions();
    return () => {
      cancelled = true;
    };
  }, [open, task, initialCompanyId, initialLeadId, user]);

  const filteredLeads = companyId
    ? leads.filter((l) => (l.companyId?.id || l.companyId) === companyId)
    : leads;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < 3) {
      setError('Task title must be at least 3 characters.');
      return;
    }
    if (!companyId && !leadId) {
      setError('Please select at least a Company or a Lead.');
      return;
    }
    if (!dueDate) {
      setError('Please select a due date and time.');
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      assignedTo: assignedTo || user?.id,
      companyId: companyId || null,
      leadId: leadId || null,
      dueDate: new Date(dueDate).toISOString(),
      status,
    };

    setSubmitting(true);
    try {
      const res = isEdit
        ? await updateTask(task.id, payload)
        : await createTask(payload);
      onSaved?.(res?.data?.task, isEdit);
      onClose?.();
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Failed to save task.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => { if (!nextOpen) onClose?.(); }}>
      <DialogContent title={isEdit ? 'Edit Task' : 'Create Follow-Up Task'} maxWidth="520px">
        <div className="mb-4 shrink-0 pr-7">
          <DialogTitle className="text-base font-semibold text-[var(--mp-text-primary)]">
            {isEdit ? 'Edit Task' : 'Create Follow-Up Task'}
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs text-[var(--mp-text-secondary)]">
            Schedule a follow-up linked to an authorized company or lead.
          </DialogDescription>
        </div>
        <form onSubmit={handleSubmit} className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-0.5">
        {error ? <ErrorAlert message={error} /> : null}

        <Input
          label="Task Title"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Follow up on ERP pricing proposal"
          maxLength={150}
        />

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--mp-text-primary)]">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Optional notes or call agenda..."
            className="w-full rounded-[6px] border border-[var(--mp-border-strong)] bg-[var(--mp-bg-input)] px-3 py-2 text-sm text-[var(--mp-text-primary)] placeholder:text-[var(--mp-text-muted)] focus:border-[var(--mp-primary)] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select
            label="Company"
            value={companyId}
            onChange={(e) => {
              const nextCompanyId = e.target.value;
              setCompanyId(nextCompanyId);
              if (leadId) {
                const selectedLead = leads.find((l) => l.id === leadId);
                const leadCompId = selectedLead?.companyId?.id || selectedLead?.companyId;
                if (nextCompanyId && leadCompId !== nextCompanyId) {
                  setLeadId('');
                }
              }
            }}
            options={[
              { value: '', label: 'Select company (optional if lead set)' },
              ...companies.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />

          <Select
            label="Lead"
            value={leadId}
            onChange={(e) => {
              const nextLeadId = e.target.value;
              setLeadId(nextLeadId);
              if (nextLeadId && !companyId) {
                const selectedLead = leads.find((l) => l.id === nextLeadId);
                const leadCompId = selectedLead?.companyId?.id || selectedLead?.companyId;
                if (leadCompId) setCompanyId(leadCompId);
              }
            }}
            options={[
              { value: '', label: 'Select lead (optional if company set)' },
              ...filteredLeads.map((l) => ({ value: l.id, label: l.title })),
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select
            label="Assigned To"
            value={assignedTo}
            disabled={user?.role === 'Sales Representative'}
            onChange={(e) => setAssignedTo(e.target.value)}
            options={assignees.map((u) => ({
              value: u.id,
              label: `${u.name} (${u.role})`,
            }))}
          />

          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: 'Pending', label: 'Pending' },
              { value: 'In Progress', label: 'In Progress' },
              { value: 'Completed', label: 'Completed' },
            ]}
          />
        </div>

        <Input
          label="Due Date & Time (Local)"
          type="datetime-local"
          required
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={submitting}>
            {isEdit ? 'Save Changes' : 'Create Task'}
          </Button>
        </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default TaskFormModal;
