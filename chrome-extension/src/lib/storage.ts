import type { ExtensionSettings, OperationState } from '../types';
import { getDefaultDeviceName } from './device';

const STORAGE_KEY = 'atlas-sync-settings';
const PULL_STATUS_KEY = 'atlas-sync-pull-status';

const defaultSettings: ExtensionSettings = {
  serverUrl: 'http://localhost:3000',
  apiToken: '',
  email: '',
  deviceId: '',
  deviceName: 'Chrome Device',
  autoSync: false,
  syncIntervalMinutes: 5,
  syncScope: 'all-windows',
};

export async function getSettings(): Promise<ExtensionSettings> {
  const stored = await chrome.storage.sync.get(STORAGE_KEY);
  const saved = (stored[STORAGE_KEY] as Partial<ExtensionSettings> | undefined) ?? {};

  const merged: ExtensionSettings = {
    ...defaultSettings,
    ...saved,
  };

  if (!merged.deviceId) {
    merged.deviceId = crypto.randomUUID();
  }

  if (!saved.deviceName) {
    merged.deviceName = await getDefaultDeviceName();
  }

  await chrome.storage.sync.set({ [STORAGE_KEY]: merged });
  return merged;
}

export async function saveSettings(partial: Partial<ExtensionSettings>) {
  const current = await getSettings();
  const next: ExtensionSettings = { ...current, ...partial };
  await chrome.storage.sync.set({ [STORAGE_KEY]: next });
  return next;
}

const defaultPullStatus: OperationState = {
  kind: 'idle',
  text: 'Ready.',
  updatedAt: 0,
};

export async function getPullStatus(): Promise<OperationState> {
  const stored = await chrome.storage.local.get(PULL_STATUS_KEY);
  return (stored[PULL_STATUS_KEY] as OperationState | undefined) ?? defaultPullStatus;
}

export async function setPullStatus(status: Omit<OperationState, 'updatedAt'>) {
  const next: OperationState = {
    ...status,
    updatedAt: Date.now(),
  };
  await chrome.storage.local.set({ [PULL_STATUS_KEY]: next });
  return next;
}

export { PULL_STATUS_KEY };
