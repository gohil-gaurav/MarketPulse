import { useCallback, useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/common/Card';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { Input } from '@/components/common/Input';
import { Skeleton } from '@/components/common/Skeleton';
import { useToast } from '@/hooks/useToast';
import * as userService from '@/services/userService';
import { extractApiError } from '@/utils/apiError';
import { formatISTDateTime } from '@/utils/formatters';
import { hasLengthBetween, isRequired, validateFields } from '@/utils/validators';

export function SystemSettingsTab() {
  const { addToast } = useToast();

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [settings, setSettings] = useState(null);
  const [organizationName, setOrganizationName] = useState('');
  const [reminderWindowHours, setReminderWindowHours] = useState('24');
  const [fieldErrors, setFieldErrors] = useState({});
  const [saveError, setSaveError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const loadSettings = useCallback(() => {
    return userService
      .getSystemSettings()
      .then((data) => {
        setSettings(data);
        setOrganizationName(data.organizationName || 'MarketPulse');
        setReminderWindowHours(String(data.reminderWindowHours ?? 24));
        setLoadError('');
      })
      .catch((err) => {
        setLoadError(extractApiError(err, 'Failed to load system settings.').message);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    let active = true;
    userService
      .getSystemSettings()
      .then((data) => {
        if (!active) return;
        setSettings(data);
        setOrganizationName(data.organizationName || 'MarketPulse');
        setReminderWindowHours(String(data.reminderWindowHours ?? 24));
        setLoadError('');
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(extractApiError(err, 'Failed to load system settings.').message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    if (isSaving) return;

    const hoursNum = Number(reminderWindowHours);
    const errors = validateFields({
      organizationName: () => {
        if (!isRequired(organizationName)) return 'Organization name is required.';
        if (!hasLengthBetween(organizationName, 2, 100)) {
          return 'Organization name must be 2 to 100 characters.';
        }
        return '';
      },
      reminderWindowHours: () => {
        if (!Number.isInteger(hoursNum) || hoursNum < 1 || hoursNum > 168) {
          return 'Reminder window must be an integer between 1 and 168 hours.';
        }
        return '';
      },
    });

    setFieldErrors(errors);
    setSaveError('');
    if (Object.keys(errors).length > 0) return;

    setIsSaving(true);
    try {
      const updated = await userService.updateSystemSettings({
        organizationName: organizationName.trim(),
        reminderWindowHours: hoursNum,
      });
      setSettings(updated);
      addToast({
        title: 'System settings saved',
        description: `Reminder window set to ${updated.reminderWindowHours}h.`,
        tone: 'success',
      });
    } catch (err) {
      setSaveError(extractApiError(err, 'Failed to update settings.').message);
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-28 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loadError) {
    return <ErrorAlert title="Unable to load system settings" message={loadError} onRetry={loadSettings} />;
  }

  const events = settings?.baselineScoringRules?.events || [];
  const bands = settings?.baselineScoringRules?.bands || [];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Organization & Reminder Settings</CardTitle>
          <CardDescription>
            Global configuration stored in the singleton system_settings record (Admin only).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} noValidate className="flex flex-col gap-4">
            {saveError && <ErrorAlert title="Update failed" message={saveError} />}

            <Input
              label="Organization name"
              required
              disabled={isSaving}
              value={organizationName}
              onChange={(e) => {
                setOrganizationName(e.target.value);
                if (fieldErrors.organizationName) {
                  setFieldErrors((p) => ({ ...p, organizationName: '' }));
                }
              }}
              error={fieldErrors.organizationName}
            />

            <Input
              label="Follow-up reminder window (hours)"
              type="number"
              min={1}
              max={168}
              step={1}
              required
              hint="Allowed range: 1 to 168 hours prior to task due date."
              disabled={isSaving}
              value={reminderWindowHours}
              onChange={(e) => {
                setReminderWindowHours(e.target.value);
                if (fieldErrors.reminderWindowHours) {
                  setFieldErrors((p) => ({ ...p, reminderWindowHours: '' }));
                }
              }}
              error={fieldErrors.reminderWindowHours}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--mp-border)] pt-3">
              <span className="text-xs text-[var(--mp-text-secondary)]">
                Last updated: {formatISTDateTime(settings?.updatedAt)}
              </span>
              <Button type="submit" isLoading={isSaving} loadingText="Saving...">
                Save settings
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Baseline Buying Intent Scoring Rules</CardTitle>
            <Badge tone="neutral">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Immutable</span>
            </Badge>
          </div>
          <CardDescription>
            Official rule-based event weights and thresholds enforced on the backend (cap:{' '}
            {settings?.baselineScoringRules?.cap ?? 100}).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="overflow-hidden rounded-[6px] border border-[var(--mp-border)]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] text-[var(--mp-text-secondary)]">
                  <th className="px-3 py-2 font-medium">Website Event</th>
                  <th className="px-3 py-2 text-right font-medium">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--mp-border)]">
                {events.map((rule) => (
                  <tr key={rule.eventType}>
                    <td className="px-3 py-2 text-[var(--mp-text-primary)]">{rule.eventType}</td>
                    <td className="px-3 py-2 text-right font-medium tabular-nums text-[var(--mp-text-primary)]">
                      +{rule.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-2">
            {bands.map((band) => (
              <Badge key={band.level} tone="neutral">
                {band.level}: {band.min}–{band.max}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default SystemSettingsTab;
