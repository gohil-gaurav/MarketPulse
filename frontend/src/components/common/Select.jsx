import { useId } from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';

export function Select({
  id,
  label,
  value,
  onValueChange,
  options = [],
  placeholder = 'Select an option',
  error,
  required = false,
  disabled = false,
  className,
}) {
  const generatedId = useId();
  const triggerId = id || generatedId;
  const errorId = `${triggerId}-error`;

  return (
    <div className="flex flex-col gap-1.5">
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
      <SelectPrimitive.Root
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
      >
        <SelectPrimitive.Trigger
          id={triggerId}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(
            'inline-flex h-9 w-full items-center justify-between gap-2 rounded-[6px] border bg-[var(--mp-bg-surface)] px-3 text-sm text-[var(--mp-text-primary)] data-[placeholder]:text-[var(--mp-text-secondary)] disabled:opacity-55 disabled:cursor-not-allowed',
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
                  className="relative flex cursor-pointer select-none items-center rounded-[4px] py-1.5 pl-8 pr-3 text-sm text-[var(--mp-text-primary)] outline-none data-[highlighted]:bg-[var(--mp-bg-hover)] data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed"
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
      {error && (
        <p id={errorId} role="alert" className="text-xs text-[var(--mp-danger-fg)]">
          {error}
        </p>
      )}
    </div>
  );
}

export default Select;
