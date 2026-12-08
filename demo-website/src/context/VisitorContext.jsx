import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  bootstrapDemoSession,
  fetchDemoCompanies,
  linkVisitorToCompany,
  postActivityWithRetry,
} from '@/services/trackingService';
import { VisitorContext } from './visitorContextValue';

const STORAGE_KEY = 'jewelerp_visitor_state_v1';
const SESSION_INACTIVITY_MS = 30 * 60 * 1000; // 30 minutes (UD-05)
const NAV_DEDUPE_WINDOW_MS = 1500; // Guards React StrictMode double-mount without blocking genuine revisits
const OBJECT_ID_REGEX = /^[a-f0-9]{24}$/i;

function generateUuid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function loadStoredVisitor() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.visitorId || !parsed?.visitorToken || !parsed?.sessionId) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveStoredVisitor(state) {
  try {
    if (!state) {
      window.localStorage.removeItem(STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

function getCampaignIdFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const campaignId = params.get('campaignId');
    return campaignId && OBJECT_ID_REGEX.test(campaignId) ? campaignId : undefined;
  } catch {
    return undefined;
  }
}

export function VisitorProvider({ children }) {
  const [visitor, setVisitor] = useState(() => loadStoredVisitor());
  const [demoCompanies, setDemoCompanies] = useState([]);
  const [companiesLoading, setCompaniesLoading] = useState(true);
  const [trackingStatus, setTrackingStatus] = useState({
    lastEvent: null,
    error: '',
    isSyncing: false,
  });

  const visitorRef = useRef(visitor);
  visitorRef.current = visitor;

  const bootstrapPromiseRef = useRef(null);
  const recentNavEventsRef = useRef(new Map());

  const updateVisitorState = useCallback((next) => {
    visitorRef.current = next;
    setVisitor(next);
    saveStoredVisitor(next);
  }, []);

  const ensureSession = useCallback(
    async ({ forceRotate = false, nextPublicCompanyKey } = {}) => {
      if (!forceRotate && visitorRef.current?.visitorId && visitorRef.current?.visitorToken) {
        return visitorRef.current;
      }

      if (!forceRotate && bootstrapPromiseRef.current) {
        return bootstrapPromiseRef.current;
      }

      const promise = (async () => {
        const sessionData = await bootstrapDemoSession({ rotateVisitor: forceRotate });
        const nextState = {
          visitorId: sessionData.visitorId,
          visitorToken: sessionData.visitorToken,
          sessionId: sessionData.sessionId,
          expiresAt: sessionData.expiresAt,
          lastActivityAt: Date.now(),
          publicCompanyKey:
            nextPublicCompanyKey !== undefined
              ? nextPublicCompanyKey
              : forceRotate
                ? ''
                : visitorRef.current?.publicCompanyKey || '',
          isLinked: false,
        };
        updateVisitorState(nextState);
        return nextState;
      })();

      if (!forceRotate) {
        bootstrapPromiseRef.current = promise;
      }

      try {
        return await promise;
      } finally {
        if (!forceRotate) {
          bootstrapPromiseRef.current = null;
        }
      }
    },
    [updateVisitorState],
  );

  useEffect(() => {
    let active = true;
    ensureSession().catch(() => {
      // Backend may be offline during static preview; handled gracefully on interaction
    });

    fetchDemoCompanies()
      .then((list) => {
        if (active) setDemoCompanies(list);
      })
      .catch(() => {
        if (active) setDemoCompanies([]);
      })
      .finally(() => {
        if (active) setCompaniesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ensureSession]);

  const trackEvent = useCallback(
    async ({ eventType, visitedPage, metadata = {}, eventId, isNavigation = false }) => {
      let current = await ensureSession();
      const now = Date.now();

      // Check 30-minute inactivity rule (UD-05)
      if (current.lastActivityAt && now - current.lastActivityAt > SESSION_INACTIVITY_MS) {
        const nextSessionId = generateUuid();
        const repeatedPayload = {
          eventId: generateUuid(),
          visitorId: current.visitorId,
          visitorToken: current.visitorToken,
          sessionId: nextSessionId,
          eventType: 'Repeated Visit',
          visitedPage,
          ...(current.publicCompanyKey ? { publicCompanyKey: current.publicCompanyKey } : {}),
        };
        current = {
          ...current,
          sessionId: nextSessionId,
          lastActivityAt: now,
        };
        updateVisitorState(current);
        try {
          await postActivityWithRetry(repeatedPayload);
        } catch {
          // Non-blocking repeated-visit emission
        }
      } else {
        current = { ...current, lastActivityAt: now };
        updateVisitorState(current);
      }

      // Guard React StrictMode double-mount on navigation events
      if (isNavigation) {
        const dedupeKey = `${current.sessionId}:${eventType}:${visitedPage}`;
        const lastSentAt = recentNavEventsRef.current.get(dedupeKey) || 0;
        if (now - lastSentAt < NAV_DEDUPE_WINDOW_MS) {
          return null;
        }
        recentNavEventsRef.current.set(dedupeKey, now);
      }

      const campaignId = getCampaignIdFromUrl();
      const payload = {
        eventId: eventId || generateUuid(),
        visitorId: current.visitorId,
        visitorToken: current.visitorToken,
        sessionId: current.sessionId,
        eventType,
        visitedPage,
        ...(current.publicCompanyKey ? { publicCompanyKey: current.publicCompanyKey } : {}),
        ...(campaignId ? { campaignId } : {}),
        ...(Object.keys(metadata).length > 0 ? { metadata } : {}),
      };

      try {
        const result = await postActivityWithRetry(payload);
        if (current.publicCompanyKey && !current.isLinked) {
          updateVisitorState({ ...current, isLinked: true });
        }
        setTrackingStatus({
          lastEvent: { eventType, visitedPage, at: new Date().toISOString() },
          error: '',
          isSyncing: false,
        });
        return result;
      } catch (err) {
        const code = err?.response?.data?.error?.code;
        if (code === 'INVALID_VISITOR_TOKEN' || code === 'VISITOR_TOKEN_EXPIRED') {
          const refreshed = await ensureSession({
            forceRotate: true,
            nextPublicCompanyKey: current.publicCompanyKey || '',
          });
          const retryPayload = {
            ...payload,
            visitorId: refreshed.visitorId,
            visitorToken: refreshed.visitorToken,
            sessionId: refreshed.sessionId,
          };
          const retryResult = await postActivityWithRetry(retryPayload);
          setTrackingStatus({
            lastEvent: { eventType, visitedPage, at: new Date().toISOString() },
            error: '',
            isSyncing: false,
          });
          return retryResult;
        }

        setTrackingStatus((prev) => ({
          ...prev,
          error: err?.response?.data?.error?.message || 'Activity tracking unavailable.',
          isSyncing: false,
        }));
        throw err;
      }
    },
    [ensureSession, updateVisitorState],
  );

  const touchActivityTimestamp = useCallback(async () => {
    const current = await ensureSession();
    const now = Date.now();
    if (current.lastActivityAt && now - current.lastActivityAt > SESSION_INACTIVITY_MS) {
      const nextSessionId = generateUuid();
      const updated = { ...current, sessionId: nextSessionId, lastActivityAt: now };
      updateVisitorState(updated);
      try {
        await postActivityWithRetry({
          eventId: generateUuid(),
          visitorId: updated.visitorId,
          visitorToken: updated.visitorToken,
          sessionId: nextSessionId,
          eventType: 'Repeated Visit',
          visitedPage: '/about',
          ...(updated.publicCompanyKey ? { publicCompanyKey: updated.publicCompanyKey } : {}),
        });
      } catch {
        // Non-blocking
      }
    } else {
      updateVisitorState({ ...current, lastActivityAt: now });
    }
  }, [ensureSession, updateVisitorState]);

  const selectDemoCompany = useCallback(
    async (publicCompanyKey) => {
      const current = await ensureSession();
      const normalized = publicCompanyKey || '';
      if (normalized === (current.publicCompanyKey || '')) return;

      setTrackingStatus((prev) => ({ ...prev, isSyncing: true, error: '' }));
      try {
        if (normalized && !current.isLinked && !current.publicCompanyKey) {
          await linkVisitorToCompany({
            visitorId: current.visitorId,
            visitorToken: current.visitorToken,
            publicCompanyKey: normalized,
          });
          updateVisitorState({
            ...current,
            publicCompanyKey: normalized,
            isLinked: true,
            lastActivityAt: Date.now(),
          });
        } else {
          // Switching simulated companies rotates to a clean visitor stream (anti-relinking)
          await ensureSession({
            forceRotate: true,
            nextPublicCompanyKey: normalized,
          });
        }
        setTrackingStatus((prev) => ({ ...prev, isSyncing: false, error: '' }));
      } catch (err) {
        setTrackingStatus((prev) => ({
          ...prev,
          isSyncing: false,
          error: err?.response?.data?.error?.message || 'Unable to switch simulated company.',
        }));
      }
    },
    [ensureSession, updateVisitorState],
  );

  const resetVisitorSession = useCallback(async () => {
    setTrackingStatus((prev) => ({ ...prev, isSyncing: true, error: '' }));
    try {
      await ensureSession({ forceRotate: true, nextPublicCompanyKey: '' });
      setTrackingStatus({ lastEvent: null, error: '', isSyncing: false });
    } catch {
      setTrackingStatus((prev) => ({ ...prev, isSyncing: false }));
    }
  }, [ensureSession]);

  const value = useMemo(
    () => ({
      visitor,
      demoCompanies,
      companiesLoading,
      trackingStatus,
      trackEvent,
      touchActivityTimestamp,
      selectDemoCompany,
      resetVisitorSession,
      generateUuid,
    }),
    [
      visitor,
      demoCompanies,
      companiesLoading,
      trackingStatus,
      trackEvent,
      touchActivityTimestamp,
      selectDemoCompany,
      resetVisitorSession,
    ],
  );

  return <VisitorContext.Provider value={value}>{children}</VisitorContext.Provider>;
}
