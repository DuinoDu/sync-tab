export interface TabInfo {
  url: string;
  title?: string;
  faviconUrl?: string;
  pinned: boolean;
  windowId?: number;
  tabIndex?: number;
}

export interface DeviceInfo {
  id: string;
  name: string;
  lastSync: string | null;
  tabCount?: number;
  tabs?: TabInfo[];
}

export interface PushTabsPayload {
  deviceId: string;
  deviceName: string;
  tabs: TabInfo[];
}

export type SyncScope = 'current-window' | 'all-windows';

export interface ExtensionSettings {
  serverUrl: string;
  apiToken: string;
  email: string;
  deviceId: string;
  deviceName: string;
  autoSync: boolean;
  syncIntervalMinutes: number;
  syncScope: SyncScope;
}

export type OperationState = {
  kind: 'idle' | 'running' | 'success' | 'error';
  text: string;
  updatedAt: number;
};
