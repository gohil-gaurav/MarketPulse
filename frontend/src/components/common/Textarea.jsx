import { forwardRef, useId } from 'react';
import { cn } from '@/utils/cn';

export const Textarea = forwardRef(function Textarea(
  { id, label, hint, error, required = false, rows = 3, className, ...props },
  ref,
) {
  const generatedId = useId();
  const textareaId = id || generatedId;
  const errorId = `${textareaId}-error`;
  const hintId = `${textareaId}-hint`;

  const describedBy = [error ? errorId : null, hint ? hintId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={textareaId}
          className="text-xs font-medium text-[var(--mp-text-primary)]"
        >
          {label}
          {required && (
            <span className="ml-0.5 text-[var(--mp-danger-fg)]" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <textarea
        ref={ref}
        id={textareaId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={describedBy}
        className={cn(
          'w-full rounded-[6px] border bg-[var(--mp-bg-surface)] px-3 py-2 text-sm text-[var(--mp-text-primary)] placeholder:text-[var(--mp-text-secondary)] transition-colors duration-150 disabled:opacity-55 disabled:cursor-not-allowed',
          error
            ? 'border-[var(--mp-danger-fg)]'
            : 'border-[var(--mp-border-strong)] focus:border-[var(--mp-primary)]',
          className,
        )}
        {...props}
      />
      {hint && !error && (
        <p id={hintId} className="text-xs text-[var(--mp-text-secondary)]">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-[var(--mp-danger-fg)]">
          {error}
        </p>
      )}
    </div>
  );
});

export default Textarea;
