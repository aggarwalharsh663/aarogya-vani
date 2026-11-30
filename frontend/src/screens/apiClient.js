// API Client for Aarogya Vani matching /docs/api.md
// Security: JWT token is stored strictly in in-memory JS state (never localStorage or cookies).

let authToken = null;
let currentUser = null;
let demoModeActive = true;

export function setAuthSession(token, user, isDemo = false) {
  authToken = token || null;
  currentUser = user || null;
  demoModeActive = Boolean(isDemo);
}

export function clearAuthSession() {
  authToken = null;
  currentUser = null;
}

export function getAuthSession() {
  return { token: authToken, user: currentUser, isDemoMode: demoModeActive };
}

export function resolveApiUrl(path, baseUrl = (typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_API_BASE_URL : '')) {
  const cleanBase = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!cleanBase) return path;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(resolveApiUrl(path), { ...options, headers });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const err = new Error(data?.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export async function getHealth() {
  return apiFetch('/api/health', { method: 'GET' });
}

export async function demoLogin() {
  const data = await apiFetch('/api/auth/demo', { method: 'POST' });
  setAuthSession(data.token, data.user, true);
  return data;
}

export async function login(email, password) {
  const data = await apiFetch('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  setAuthSession(data.token, data.user, false);
  return data;
}

export async function createSession(language = 'hi', isSample = false) {
  return apiFetch('/api/sessions', {
    method: 'POST',
    body: JSON.stringify({ language, isSample: Boolean(isSample) })
  });
}

export async function recordConsent(sessionId, accepted = true) {
  return apiFetch(`/api/sessions/${encodeURIComponent(sessionId)}/consent`, {
    method: 'POST',
    body: JSON.stringify({ accepted })
  });
}

export async function submitVoiceTurn(sessionId, text, confidence = 0.95, questionId) {
  const payload = questionId ? { text, confidence, questionId } : { text, confidence };
  return apiFetch(`/api/sessions/${encodeURIComponent(sessionId)}/turn`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function fetchSessionTranscript(sessionId) {
  return apiFetch(`/api/sessions/${encodeURIComponent(sessionId)}/transcript`, {
    method: 'GET'
  });
}

export async function translateTranscript(text, sourceLang, targetLang) {
  return apiFetch('/api/translate', {
    method: 'POST',
    body: JSON.stringify({ text, sourceLang, targetLang })
  });
}

export async function buildServerSummary(sessionId) {
  return apiFetch(`/api/sessions/${encodeURIComponent(sessionId)}/summary`, {
    method: 'POST'
  });
}

export async function confirmServerSummary(sessionId, confirmed = true, correction) {
  const payload = correction !== undefined ? { confirmed, correction } : { confirmed };
  return apiFetch(`/api/sessions/${encodeURIComponent(sessionId)}/confirm`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function deleteSession(sessionId) {
  return apiFetch(`/api/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE'
  });
}

export async function fetchDoctorSummaries() {
  return apiFetch('/api/doctor/summaries', { method: 'GET' });
}

export async function fetchDoctorSummaryDetail(idOrToken) {
  return apiFetch(`/api/doctor/summaries/${encodeURIComponent(idOrToken)}`, { method: 'GET' });
}
