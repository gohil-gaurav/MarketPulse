import { useId } from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';

export function Select({
  id,
  label,
  hint,
  value,
  onValueChange,
  onChange,
  options = [],
  children,
  placeholder = 'Select an option',
  error,
  required = false,
  disabled = false,
  className,
  ...props
}) {
  const generatedId = useId();
  const triggerId = id || generatedId;
  const errorId = `${triggerId}-error`;
  const hintId = `${triggerId}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;

  function handleValueChange(nextValue) {
    if (typeof onValueChange === 'function') {
      onValueChange(nextValue);
    } else if (typeof onChange === 'function') {
      onChange({ target: { value: nextValue } });
    }
  }

  const useNativeSelect = Boolean(children);

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {label && (
        <label
          htmlFor={triggerId}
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

      {useNativeSelect ? (
        <div className="relative">
          <select
            id={triggerId}
            value={value}
            onChange={(e) => {
              onChange?.(e);
              onValueChange?.(e.target.value);
            }}
            required={required}
            disabled={disabled}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            className={cn(
              'h-9 w-full appearance-none truncate rounded-[6px] border bg-[var(--mp-bg-input)] pl-3 pr-8 text-sm text-[var(--mp-text-primary)] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-55',
              error
                ? 'border-[var(--mp-danger-fg)]'
                : 'border-[var(--mp-border-strong)] focus:border-[var(--mp-primary)]',
              className,
            )}
            {...props}
          >
            {children}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mp-text-secondary)]"
            aria-hidden="true"
          />
        </div>
      ) : (
        <SelectPrimitive.Root
          value={value}
          onValueChange={handleValueChange}
          disabled={disabled}
        >
          <SelectPrimitive.Trigger
            id={triggerId}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            className={cn(
              'inline-flex h-9 w-full items-center justify-between gap-2 rounded-[6px] border bg-[var(--mp-bg-input)] px-3 text-sm text-[var(--mp-text-primary)] data-[placeholder]:text-[var(--mp-text-muted)] disabled:cursor-not-allowed disabled:opacity-55',
              error ? 'border-[var(--mp-danger-fg)]' : 'border-[var(--mp-border-strong)]',
              className,
            )}
          >
            <SelectPrimitive.Value placeholder={placeholder} />
            <SelectPrimitive.Icon asChild>
              <ChevronDown className="h-4 w-4 text-[var(--mp-text-secondary)]" aria-hidden="true" />
            </SelectPrimitive.Icon>
          </SelectPrimitive.Trigger>
          <SelectPrimitive.Portal>
            <SelectPrimitive.Content
              position="popper"
              sideOffset={4}
              className="z-50 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-[6px] border border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] p-1 shadow-[var(--mp-shadow-pop)]"
            >
              <SelectPrimitive.Viewport>
                {options.map((opt) => (
                  <SelectPrimitive.Item
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled}
                    className="relative flex cursor-pointer select-none items-center rounded-[4px] py-1.5 pl-8 pr-3 text-sm text-[var(--mp-text-primary)] outline-none data-[highlighted]:bg-[var(--mp-bg-hover)] data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50"
                  >
                    <span className="absolute left-2 flex h-4 w-4 items-center justify-center">
                      <SelectPrimitive.ItemIndicator>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </SelectPrimitive.ItemIndicator>
                    </span>
                    <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
                  </SelectPrimitive.Item>
                ))}
              </SelectPrimitive.Viewport>
            </SelectPrimitive.Content>
          </SelectPrimitive.Portal>
        </SelectPrimitive.Root>
      )}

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
}

export default Select;
