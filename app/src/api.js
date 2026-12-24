// API client: the ONLY module in the frontend that calls fetch. All URLs are relative (/api).
// Non-OK responses throw an Error with the server's detail (or statusText) and a numeric .status.

const OFFLINE_MESSAGE =
  'Cannot reach the service. Start the API (python scripts/dev.py) and try again.';
const SERVER_MESSAGE =
  'The service is not available right now. Please try again in a moment. If it stays down, restart the API with python scripts/dev.py.';

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(path, options);
  } catch (_) {
    // The API is down, or the network is off. The proxy cannot reach port 8000.
    const offline = new Error(OFFLINE_MESSAGE);
    offline.status = 0;
    throw offline;
  }

  if (!res.ok) {
    // A 500 from the dev proxy usually means the API process is not running. The
    // proxy sends plain text, so do not show that raw text to the user.
    let message = res.status >= 500 ? SERVER_MESSAGE : res.statusText || `Request failed (${res.status})`;
    let requestId = '';
    try {
      const body = await res.json();
      requestId = body.request_id || '';
      const detail = body.detail || body.error || body.message;
      if (detail && res.status < 500) {
        message = typeof detail === 'string' ? detail : JSON.stringify(detail);
      }
    } catch (_) {
      // Body was not JSON; keep the message above.
    }
    const err = new Error(requestId ? `${message} (request id: ${requestId})` : message);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

function postJson(path, payload) {
  return request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export function health() {
  return request('/api/health');
}

export function analyze(text, language) {
  return postJson('/api/analyze', { text, language });
}

export function answers(profile, answerMap, language = 'en') {
  return postJson('/api/answers', { profile, answers: answerMap, language });
}

// Not in the current backend contract; assumes GET /api/schemes/{id}.
export function getScheme(id) {
  return request(`/api/schemes/${encodeURIComponent(id)}`);
}

export function saveTracker(entry) {
  return postJson('/api/tracker', entry);
}

export function getTracker(userId) {
  return request(`/api/tracker/${encodeURIComponent(userId)}`);
}

export function reportOutdated(schemeId, note = '') {
  return postJson('/api/report-outdated', { scheme_id: schemeId, note });
}

export function icsUrl(userId) {
  return `/api/reminders/ics?user_id=${encodeURIComponent(userId)}`;
}

export function getUserId() {
  const KEY = 'cwy_user_id';
  let id = null;
  try {
    id = localStorage.getItem(KEY);
  } catch (_) {
    // Storage unavailable; fall through and use an in-memory id.
  }
  if (!id) {
    id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : Math.random().toString(36).slice(2) + Date.now().toString(36);
    try {
      localStorage.setItem(KEY, id);
    } catch (_) {
      // Storage unavailable; the id lasts for this page load only.
    }
  }
  return id;
}
