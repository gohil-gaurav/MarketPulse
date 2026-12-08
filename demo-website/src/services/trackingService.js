import publicApi from './publicApi';

const RETRYABLE_DELAYS_MS = [600, 1500];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableError(err) {
  if (!err?.response) return true; // Network / timeout / cold-start
  return err.response.status >= 500;
}

export async function bootstrapDemoSession({ rotateVisitor = false } = {}) {
  const res = await publicApi.post('/activities/demo-session', { rotateVisitor });
  return res.data?.data;
}

export async function fetchDemoCompanies() {
  const res = await publicApi.get('/activities/demo-companies');
  return res.data?.data?.companies || [];
}

export async function linkVisitorToCompany({ visitorId, visitorToken, publicCompanyKey }) {
  const res = await publicApi.post('/activities/link-visitor', {
    visitorId,
    visitorToken,
    publicCompanyKey,
  });
  return res.data?.data;
}

export async function postActivityWithRetry(payload) {
  let attempt = 0;
  while (true) {
    try {
      const res = await publicApi.post('/activities', payload);
      return res.data?.data;
    } catch (err) {
      if (!isRetryableError(err) || attempt >= RETRYABLE_DELAYS_MS.length) {
        throw err;
      }
      await sleep(RETRYABLE_DELAYS_MS[attempt]);
      attempt += 1;
    }
  }
}
