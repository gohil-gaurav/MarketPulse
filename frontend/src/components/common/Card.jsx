import { cn } from '@/utils/cn';

export function Card({ className, title, description, action, children, ...props }) {
  const hasHeaderProps = Boolean(title || description || action);

  return (
    <div
      className={cn(
        'rounded-[8px] border border-[var(--mp-border)] bg-[var(--mp-bg-surface)] text-[var(--mp-text-primary)]',
        className,
      )}
      {...props}
    >
      {hasHeaderProps ? (
        <>
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              {title && <CardTitle>{title}</CardTitle>}
              {description && <CardDescription>{description}</CardDescription>}
            </div>
            {action && <div className="shrink-0">{action}</div>}
          </CardHeader>
          <CardContent>{children}</CardContent>
        </>
      ) : (
        children
      )}
    </div>
  );
}

export function CardHeader({ className, children, ...props }) {
  return (
    <div
      className={cn('flex flex-col gap-1 border-b border-[var(--mp-border)] px-5 py-4', className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }) {
  return (
    <h2
      className={cn('text-base font-semibold tracking-[-0.01em] text-[var(--mp-text-primary)]', className)}
      {...props}
    >
      {children}
    </h2>
  );
}

export function CardDescription({ className, children, ...props }) {
  return (
    <p className={cn('text-xs text-[var(--mp-text-secondary)]', className)} {...props}>
      {children}
    </p>
  );
}

export function CardContent({ className, children, ...props }) {
  return (
    <div className={cn('p-5', className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children, ...props }) {
  return (
    <div
      className={cn('flex items-center justify-end gap-2 border-t border-[var(--mp-border)] px-5 py-3', className)}
      {...props}
    >
      {children}
    </div>
  );
}
