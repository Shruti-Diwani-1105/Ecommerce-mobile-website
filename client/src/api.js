const CART_SESSION_KEY = 'smart_cart_session_id';

export function getCartSessionId() {
  let id = localStorage.getItem(CART_SESSION_KEY);
  if (!id) {
    id = 'sc_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(CART_SESSION_KEY, id);
  }
  return id;
}

export async function apiFetch(path, options = {}) {
  const { auth = null, body, headers = {}, ...rest } = options;
  const finalHeaders = {
    'x-cart-session': getCartSessionId(),
    ...headers,
  };

  if (body && !(body instanceof FormData)) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  if (auth === 'customer') {
    const token = localStorage.getItem('customer_token');
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
  } else if (auth === 'admin') {
    const token = localStorage.getItem('admin_token');
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api${path}`, {
    ...rest,
    headers: finalHeaders,
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function formatINR(amount) {
  return `₹ ${Number(amount || 0).toLocaleString('en-IN')}`;
}
