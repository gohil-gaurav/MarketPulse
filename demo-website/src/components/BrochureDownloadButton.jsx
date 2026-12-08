import { useState } from 'react';
import { Download } from 'lucide-react';
import { useVisitor } from '@/hooks/useVisitor';
import { cn } from '@/utils/cn';

const BROCHURE_PATH = '/jewellery-erp-brochure.pdf';
const BROCHURE_NAME = 'jewellery-erp-brochure.pdf';

export function BrochureDownloadButton({
  visitedPage = '/',
  variant = 'secondary',
  className = '',
  label = 'Download Brochure (PDF)',
}) {
  const { trackEvent, generateUuid } = useVisitor();
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);

    try {
      // Trigger static PDF download directly from demo-website/public
      const anchor = document.createElement('a');
      anchor.href = BROCHURE_PATH;
      anchor.download = BROCHURE_NAME;
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);

      await trackEvent({
        eventId: generateUuid(),
        eventType: 'Brochure Download',
        visitedPage,
        metadata: { brochureName: BROCHURE_NAME },
      }).catch(() => {});
    } finally {
      setTimeout(() => setDownloading(false), 600);
    }
  };

  const variantClasses =
    variant === 'gold'
      ? 'border border-[var(--je-champagne)] bg-[var(--je-champagne)] text-[var(--je-obsidian)] hover:opacity-90'
      : variant === 'dark'
        ? 'border border-[var(--je-obsidian)] bg-[var(--je-obsidian)] text-[var(--je-ivory)] hover:opacity-90'
        : 'border border-[var(--je-obsidian)] bg-transparent text-[var(--je-obsidian)] hover:bg-[var(--je-surface-tint)]';

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={downloading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[6px] px-4 py-2.5 text-sm font-medium transition-all duration-150 disabled:opacity-60',
        variantClasses,
        className,
      )}
    >
      <Download className="h-4 w-4" aria-hidden="true" />
      <span>{downloading ? 'Preparing Brochure...' : label}</span>
    </button>
  );
}

export default BrochureDownloadButton;
