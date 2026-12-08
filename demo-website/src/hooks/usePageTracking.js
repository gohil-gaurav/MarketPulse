import { useEffect } from 'react';
import { useVisitor } from '@/hooks/useVisitor';

export function usePageTracking(eventType, visitedPage) {
  const { trackEvent } = useVisitor();

  useEffect(() => {
    trackEvent({
      eventType,
      visitedPage,
      isNavigation: true,
    }).catch(() => {
      // Non-blocking: UI remains functional even if backend is unreachable
    });
  }, [eventType, visitedPage, trackEvent]);
}
