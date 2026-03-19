import type { DeviceInfo, PushTabsPayload, TabInfo } from '../types';

function trimServerUrl(serverUrl: string) {
  return serverUrl.replace(/\/+$/, '');
}

async function request<T>(serverUrl: string, path: string, init: RequestInit = {}) {
  const response = await fetch(`${trimServerUrl(serverUrl)}${path}`, init);
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };

  if (!response.ok) {
    throw new Error(data.error || `Request failed with status ${response.status}`);
  }

  return data;
}

export async function register(serverUrl: string, email: string, password: string, deviceName?: string) {
  return request<{ apiToken: string; userId: number }>(serverUrl, '/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, deviceName }),
  });
}

export async function login(serverUrl: string, email: string, password: string) {
  return request<{ apiToken: string; userId: number }>(serverUrl, '/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
}

export async function pushTabs(serverUrl: string, token: string, payload: PushTabsPayload) {
  return request<{ success: boolean; tabCount: number }>(serverUrl, '/api/tabs', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
}

export async function getDevices(serverUrl: string, token: string) {
  return request<{ devices: DeviceInfo[] }>(serverUrl, '/api/devices', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function getTabs(serverUrl: string, token: string, deviceId?: string) {
  const query = deviceId ? `?deviceId=${encodeURIComponent(deviceId)}` : '';
  return request<{ devices: Array<DeviceInfo & { tabs?: TabInfo[] }> }>(serverUrl, `/api/tabs${query}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}
