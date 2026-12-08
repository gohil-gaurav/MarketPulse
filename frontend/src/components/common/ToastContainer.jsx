import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast } from '@/hooks/useToast';
import { cn } from '@/utils/cn';

const TONE_CLASSES = {
  success: 'border-[var(--mp-success-bd)] bg-[var(--mp-success-bg)] text-[var(--mp-success-fg)]',
  error: 'border-[var(--mp-danger-bd)] bg-[var(--mp-danger-bg)] text-[var(--mp-danger-fg)]',
  info: 'border-[var(--mp-border)] bg-[var(--mp-bg-elevated)] text-[var(--mp-text-primary)]',
};

const TONE_ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed right-4 top-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
    >
      {toasts.map((toast) => {
        const Icon = TONE_ICONS[toast.tone] || Info;
        return (
          <div
            key={toast.id}
            role="status"
            className={cn(
              'flex items-start justify-between gap-2 rounded-[8px] border px-3.5 py-3 shadow-[var(--mp-shadow-pop)]',
              TONE_CLASSES[toast.tone] || TONE_CLASSES.info,
            )}
          >
            <div className="flex items-start gap-2.5">
              <Icon className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <div className="text-xs">
                {toast.title && <p className="font-semibold">{toast.title}</p>}
                {toast.description && <p className="mt-0.5 opacity-90">{toast.description}</p>}
              </div>
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
              className="rounded-[4px] p-0.5 opacity-75 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default ToastContainer;
