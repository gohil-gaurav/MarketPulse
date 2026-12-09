import { AlertCircle, AlertTriangle, CheckCircle2, Circle, Flame } from 'lucide-react';
import { cn } from '@/utils/cn';

const TONE_STYLES = {
  neutral: 'bg-[var(--mp-bg-elevated)] text-[var(--mp-accent)] border-[var(--mp-border)]',
  muted: 'bg-[var(--mp-bg-elevated)] text-[var(--mp-text-muted)] border-[var(--mp-border)]',
  info: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
  primary: 'bg-[var(--mp-primary)] text-[var(--mp-primary-fg)] border-[var(--mp-primary)]',
  success: 'bg-[var(--mp-success-bg)] text-[var(--mp-success-fg)] border-[var(--mp-success-bd)]',
  warning: 'bg-[var(--mp-warn-bg)] text-[var(--mp-warn-fg)] border-[var(--mp-warn-bd)]',
  danger: 'bg-[var(--mp-danger-bg)] text-[var(--mp-danger-fg)] border-[var(--mp-danger-bd)]',
};

const TONE_ICONS = {
  neutral: Circle,
  muted: Circle,
  info: Circle,
  primary: Flame,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: AlertCircle,
};

export function Badge({ tone, variant, className, children, ...props }) {
  const resolvedTone = tone || variant || 'neutral';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 text-[11px] font-medium tracking-[0.02em]',
        TONE_STYLES[resolvedTone] || TONE_STYLES.neutral,
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status, tone = 'neutral', icon, className }) {
  const IconComponent = icon || TONE_ICONS[tone] || Circle;
  return (
    <Badge tone={tone} className={className}>
      <IconComponent className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      <span>{status}</span>
    </Badge>
  );
}
