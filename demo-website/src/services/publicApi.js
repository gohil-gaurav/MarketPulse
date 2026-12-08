import axios from 'axios';

const PUBLIC_API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Isolated public client for Pipeline 2 endpoints only (no staff JWT, no Socket.IO)
export const publicApi = axios.create({
  baseURL: PUBLIC_API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export default publicApi;
