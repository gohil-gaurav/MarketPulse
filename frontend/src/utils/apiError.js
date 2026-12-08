export function extractApiError(error, fallbackMessage = 'An unexpected error occurred.') {
  if (!error) {
    return { code: 'UNKNOWN_ERROR', message: fallbackMessage, status: null, details: [] };
  }

  const response = error.response;
  if (response?.data?.error) {
    const apiErr = response.data.error;
    return {
      code: apiErr.code || 'API_ERROR',
      message: apiErr.message || fallbackMessage,
      status: response.status ?? null,
      details: Array.isArray(apiErr.details) ? apiErr.details : [],
    };
  }

  if (error.code === 'ECONNABORTED') {
    return {
      code: 'REQUEST_TIMEOUT',
      message: 'The server is taking longer than expected to respond. Please retry shortly.',
      status: null,
      details: [],
    };
  }

  if (!response && error.request) {
    return {
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the MarketPulse server. Check your connection and try again.',
      status: null,
      details: [],
    };
  }

  return {
    code: 'CLIENT_ERROR',
    message: error.message || fallbackMessage,
    status: response?.status ?? null,
    details: [],
  };
}
