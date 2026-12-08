import { forwardRef, useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/utils/cn';

export const PasswordInput = forwardRef(function PasswordInput(
  { id, label, hint, error, required = false, className, disabled = false, ...props },
  ref,
) {
  const [visible, setVisible] = useState(false);
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const hintId = `${inputId}-hint`;

  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-xs font-medium text-[var(--mp-text-primary)]">
          {label}
          {required && (
            <span className="ml-0.5 text-[var(--mp-danger-fg)]" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative flex items-center">
        <input
          ref={ref}
          id={inputId}
          type={visible ? 'text' : 'password'}
          required={required}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-9 w-full rounded-[6px] border bg-[var(--mp-bg-surface)] pl-3 pr-10 text-sm text-[var(--mp-text-primary)] placeholder:text-[var(--mp-text-secondary)] transition-colors duration-150 disabled:opacity-55 disabled:cursor-not-allowed',
            error
              ? 'border-[var(--mp-danger-fg)]'
              : 'border-[var(--mp-border-strong)] focus:border-[var(--mp-primary)]',
            className,
          )}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          disabled={disabled}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute right-1.5 inline-flex h-7 w-7 items-center justify-center rounded-[4px] text-[var(--mp-text-secondary)] hover:bg-[var(--mp-bg-hover)] hover:text-[var(--mp-text-primary)] disabled:opacity-50"
        >
          {visible ? (
            <EyeOff className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>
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

export default PasswordInput;
