import { AlertCircle } from 'lucide-react';
import { Button } from '@/components/common/Button';

export function ErrorAlert({ title = 'Unable to load data', message, onRetry }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="flex flex-wrap items-start justify-between gap-3 rounded-[6px] border border-[var(--mp-danger-bd)] bg-[var(--mp-danger-bg)] px-4 py-3 text-[var(--mp-danger-fg)]"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <div>
          <p className="text-xs font-semibold">{title}</p>
          <p className="mt-0.5 text-xs opacity-95">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

export default ErrorAlert;
