import { Inbox } from 'lucide-react';
import { Button } from '@/components/common/Button';

export function EmptyState({
  icon = Inbox,
  title,
  description,
  actionLabel,
  onAction,
  action,
  className = '',
}) {
  const IconComponent = icon;
  return (
    <div className={`flex flex-col items-center justify-center rounded-[8px] border border-dashed border-[var(--mp-border)] bg-[var(--mp-bg-surface)] px-6 py-8 text-center ${className}`}>
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] text-[var(--mp-text-secondary)]">
        <IconComponent className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold text-[var(--mp-text-primary)]">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-xs text-[var(--mp-text-secondary)]">{description}</p>
      )}
      {action ? (
        <div className="mt-4">{action}</div>
      ) : actionLabel && onAction ? (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}

export default EmptyState;
