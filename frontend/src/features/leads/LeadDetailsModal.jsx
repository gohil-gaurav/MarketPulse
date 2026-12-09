import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MessageSquarePlus, Plus, UserCheck } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Input } from '@/components/common/Input';
import { Select } from '@/components/common/Select';
import { Textarea } from '@/components/common/Textarea';
import { LeadStageBadge } from '@/features/leads/LeadStageBadge';
import { getAllowedStageTransitions } from '@/features/leads/leadTransitions';
import { TaskFormModal } from '@/features/tasks/TaskFormModal';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { addLeadNote, assignLead, updateLead } from '@/services/leadService';
import { listTeamReps } from '@/services/userService';
import { extractApiError } from '@/utils/apiError';
import { formatINR, formatISTDate, formatISTDateTime } from '@/utils/formatters';

export function LeadDetailsModal({ open, onClose, lead, onUpdated }) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const canAssign = user?.role === 'Admin' || user?.role === 'Sales Manager';

  const [reps, setReps] = useState([]);
  const [selectedRep, setSelectedRep] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [noteText, setNoteText] = useState('');
  const [savingStage, setSavingStage] = useState(false);
  const [savingAssign, setSavingAssign] = useState(false);
  const [savingFollowUp, setSavingFollowUp] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !lead) return undefined;
    let active = true;

    async function init() {
      await Promise.resolve();
      if (!active) return;
      setError('');
      setSelectedRep(lead.assignedTo || '');
      setFollowUpDate(
        lead.nextFollowUpAt ? new Date(lead.nextFollowUpAt).toISOString().slice(0, 10) : '',
      );
      setNoteText('');

      if (canAssign) {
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
  }, [open, lead, canAssign]);

  if (!lead) return null;

  const allowedTransitions = getAllowedStageTransitions(lead.status, user?.role);

  const handleStageChange = async (event) => {
    const nextStatus = event.target.value;
    if (!nextStatus || nextStatus === lead.status || savingStage) return;
    setError('');
    setSavingStage(true);
    try {
      const updated = await updateLead(lead.id, { status: nextStatus });
      addToast({
        title: 'Stage updated',
        description: `${lead.title} moved to ${updated.status}.`,
        tone: 'success',
      });
      onUpdated?.(updated);
    } catch (err) {
      setError(extractApiError(err, 'Unable to update lead stage.').message);
    } finally {
      setSavingStage(false);
    }
  };

  const handleReassign = async () => {
    if (!selectedRep || selectedRep === lead.assignedTo || savingAssign) return;
    setError('');
    setSavingAssign(true);
    try {
      const updated = await assignLead(lead.id, selectedRep);
      addToast({
        title: 'Lead reassigned',
        description: `Assigned to ${updated.assignedRep?.name || 'selected representative'}.`,
        tone: 'success',
      });
      onUpdated?.(updated);
    } catch (err) {
      setError(extractApiError(err, 'Unable to reassign lead.').message);
    } finally {
      setSavingAssign(false);
    }
  };

  const handleFollowUpSave = async () => {
    if (savingFollowUp) return;
    setError('');
    setSavingFollowUp(true);
    try {
      const updated = await updateLead(lead.id, {
        nextFollowUpAt: followUpDate ? followUpDate : null,
      });
      addToast({
        title: 'Follow-up updated',
        description: followUpDate
          ? `Next follow-up set to ${formatISTDate(followUpDate)}.`
          : 'Follow-up date cleared.',
        tone: 'success',
      });
      onUpdated?.(updated);
    } catch (err) {
      setError(extractApiError(err, 'Unable to update follow-up date.').message);
    } finally {
      setSavingFollowUp(false);
    }
  };

  const handleAddNote = async (event) => {
    event.preventDefault();
    const trimmed = noteText.trim();
    if (!trimmed || savingNote) return;
    setError('');
    setSavingNote(true);
    try {
      const updated = await addLeadNote(lead.id, trimmed);
      setNoteText('');
      addToast({
        title: 'Note added',
        description: 'Interaction note recorded.',
        tone: 'success',
      });
      onUpdated?.(updated);
    } catch (err) {
      setError(extractApiError(err, 'Unable to add note.').message);
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="720px"
      title={lead.title}
      description="Lead overview, stage progression, follow-up scheduling, and interaction notes."
    >
      <div className="space-y-5">
        {error && <ErrorAlert title="Action failed" message={error} />}

        <div className="grid gap-3 rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] p-3 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-[var(--mp-text-secondary)]">Company</p>
            <p className="mt-0.5 font-medium text-[var(--mp-text-primary)]">
              {lead.company ? (
                <Link to={`/companies/${lead.company.id}`} className="hover:underline">
                  {lead.company.name}
                </Link>
              ) : (
                '—'
              )}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--mp-text-secondary)]">Contact</p>
            <p className="mt-0.5 font-medium text-[var(--mp-text-primary)]">
              {lead.contact?.fullName || '—'}
            </p>
            {lead.contact?.email && (
              <p className="text-xs text-[var(--mp-text-secondary)]">{lead.contact.email}</p>
            )}
          </div>
          <div>
            <p className="text-xs text-[var(--mp-text-secondary)]">Estimated Value</p>
            <p className="mt-0.5 font-semibold text-[var(--mp-text-primary)] tabular-nums">
              {formatINR(lead.estimatedValue)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--mp-text-secondary)]">Current Stage</p>
            <div className="mt-1 flex items-center gap-2">
              <LeadStageBadge status={lead.status} />
              {lead.convertedAt && (
                <span className="text-[11px] text-[var(--mp-text-secondary)] tabular-nums">
                  Converted {formatISTDate(lead.convertedAt)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Move Stage"
            value={lead.status}
            onChange={handleStageChange}
            disabled={savingStage || allowedTransitions.length === 0}
            hint={
              lead.status === 'Converted'
                ? 'Converted is a terminal stage.'
                : lead.status === 'Lost' && allowedTransitions.length === 0
                  ? 'Only Admins or Sales Managers can reopen Lost leads.'
                  : undefined
            }
          >
            <option value={lead.status}>{lead.status} (Current)</option>
            {allowedTransitions.map((stage) => (
              <option key={stage} value={stage}>
                Move to {stage}
              </option>
            ))}
          </Select>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Input
                label="Next Follow-Up"
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                disabled={savingFollowUp}
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleFollowUpSave}
              isLoading={savingFollowUp}
            >
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save</span>
            </Button>
          </div>
        </div>

        {canAssign && (
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <Select
                label="Assigned Representative"
                value={selectedRep}
                onChange={(e) => setSelectedRep(e.target.value)}
                disabled={savingAssign}
              >
                <option value="">Select representative</option>
                {reps.map((r) => (
                  <option key={r.id || r._id} value={r.id || r._id}>
                    {r.name} ({r.email})
                  </option>
                ))}
              </Select>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleReassign}
              disabled={!selectedRep || selectedRep === lead.assignedTo}
              isLoading={savingAssign}
            >
              <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reassign</span>
            </Button>
          </div>
        )}

        <div className="space-y-3 border-t border-[var(--mp-border)] pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--mp-text-secondary)]">
            Notes & Interaction History ({lead.notes?.length || 0})
          </h3>

          <form onSubmit={handleAddNote} className="space-y-2">
            <Textarea
              label="Add Note"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              rows={2}
              placeholder="Record a call summary, buyer objection, or next step..."
              disabled={savingNote}
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setTaskModalOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Create Task</span>
              </Button>
              <Button type="submit" size="sm" isLoading={savingNote} disabled={!noteText.trim()}>
                <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Note</span>
              </Button>
            </div>
          </form>

          {(!lead.notes || lead.notes.length === 0) ? (
            <p className="text-xs text-[var(--mp-text-secondary)]">No notes recorded yet.</p>
          ) : (
            <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
              {[...lead.notes].reverse().map((note, idx) => (
                <div
                  key={note.id || idx}
                  className="rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] p-2.5 text-xs"
                >
                  <p className="whitespace-pre-wrap text-[var(--mp-text-primary)]">{note.text}</p>
                  <p className="mt-1.5 text-[11px] text-[var(--mp-text-secondary)] tabular-nums">
                    {note.createdBy?.name || 'Staff'} · {formatISTDateTime(note.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <TaskFormModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        initialCompanyId={lead.company?.id || ''}
        initialLeadId={lead.id || ''}
        onSaved={() => {
          addToast({
            title: 'Task created',
            description: `Follow-up task linked to ${lead.title}.`,
            variant: 'success',
          });
        }}
      />
    </Dialog>
  );
}
