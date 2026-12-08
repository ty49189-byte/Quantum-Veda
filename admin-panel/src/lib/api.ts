// Quantum Veda Admin API Client
// Seamlessly communicates with the Vercel Production Backend (https://api.quzar.in) or local Vite proxy

export const API_BASE_URL: string =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? 'https://api.quzar.in' : '');

export const ADMIN_KEY: string =
  import.meta.env.VITE_ADMIN_KEY || 'eventupdate@quantumveda';

export async function adminFetch<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  let url = endpoint;
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    url = `${API_BASE_URL}${cleanEndpoint}`;
  }

  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (!headers.has('x-admin-key')) {
    headers.set('x-admin-key', ADMIN_KEY);
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const errorText = await res.text();
    let errorJson: any;
    try {
      errorJson = JSON.parse(errorText);
    } catch {
      // not json
    }
    const message =
      errorJson?.error ||
      errorJson?.message ||
      `Request failed with status ${res.status}: ${res.statusText}`;
    throw new Error(message);
  }

  return res.json();
}
