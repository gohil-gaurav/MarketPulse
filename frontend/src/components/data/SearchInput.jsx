import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/utils/cn';

export function SearchInput({
  value = '',
  onDebouncedChange,
  placeholder = 'Search...',
  delay = 350,
  ariaLabel = 'Search',
  className,
}) {
  const [localValue, setLocalValue] = useState(value);
  const [prevValue, setPrevValue] = useState(value);

  if (value !== prevValue) {
    setPrevValue(value);
    setLocalValue(value);
  }

  const debounced = useDebounce(localValue, delay);

  useEffect(() => {
    if (typeof onDebouncedChange === 'function') {
      onDebouncedChange(debounced);
    }
  }, [debounced, onDebouncedChange]);

  return (
    <div className={cn('relative flex items-center', className)}>
      <Search
        className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--mp-text-secondary)]"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <input
        type="search"
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="h-9 w-full rounded-[6px] border border-[var(--mp-border-strong)] bg-[var(--mp-bg-surface)] pl-9 pr-8 text-sm text-[var(--mp-text-primary)] placeholder:text-[var(--mp-text-secondary)] focus:border-[var(--mp-primary)]"
      />
      {localValue && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => setLocalValue('')}
          className="absolute right-2 rounded-[4px] p-0.5 text-[var(--mp-text-secondary)] hover:text-[var(--mp-text-primary)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export default SearchInput;
