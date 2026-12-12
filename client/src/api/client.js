const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getStoredToken() {
  return localStorage.getItem('gf_token') || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('gf_token', token);
  } else {
    localStorage.removeItem('gf_token');
  }
}

async function request(path, { method = 'GET', body, token } = {}) {
  const authToken = token !== undefined ? token : getStoredToken();
  const headers = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getDemoAccounts: () => request('/auth/demo-accounts', { token: '' }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload, token: '' }),
  register: (payload) => request('/auth/register', { method: 'POST', body: payload, token: '' }),
  me: () => request('/auth/me'),

  transcribe: (payload) => request('/ai/transcribe', { method: 'POST', body: payload }),
  analyzeGrievance: (payload) => request('/ai/analyze', { method: 'POST', body: payload }),

  getDepartments: () => request('/officer/departments'),
  listGrievances: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v && v !== 'ALL') qs.set(k, v);
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/grievances${suffix}`);
  },
  createGrievance: (payload) => request('/grievances', { method: 'POST', body: payload }),
  getGrievance: (idOrCode) => request(`/grievances/${encodeURIComponent(idOrCode)}`),
  linkOfficialRef: (idOrCode, payload) =>
    request(`/grievances/${encodeURIComponent(idOrCode)}/link-official`, {
      method: 'PATCH',
      body: payload
    }),
  updateGrievanceStatus: (idOrCode, payload) =>
    request(`/grievances/${encodeURIComponent(idOrCode)}/status`, {
      method: 'PATCH',
      body: payload
    }),
  escalateGrievance: (idOrCode, payload) =>
    request(`/grievances/${encodeURIComponent(idOrCode)}/escalate`, {
      method: 'POST',
      body: payload
    }),
  remindGrievance: (idOrCode, payload) =>
    request(`/grievances/${encodeURIComponent(idOrCode)}/remind`, {
      method: 'POST',
      body: payload
    }),
  submitFeedback: (idOrCode, payload) =>
    request(`/grievances/${encodeURIComponent(idOrCode)}/feedback`, {
      method: 'POST',
      body: payload
    }),

  getOfficerStats: () => request('/officer/stats'),
  getHotspots: () => request('/officer/hotspots'),
  getSlaPolicies: () => request('/officer/sla-policies'),
  updateSlaPolicy: (id, payload) =>
    request(`/officer/sla-policies/${id}`, { method: 'PATCH', body: payload }),
  runSlaSweep: (payload) => request('/officer/sla-sweep', { method: 'POST', body: payload }),
  getAuditLogs: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v && v !== 'ALL') qs.set(k, v);
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/officer/audit-logs${suffix}`);
  }
};
