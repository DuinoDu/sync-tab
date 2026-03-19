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

export interface AuthResponse {
  apiToken: string;
  userId: number;
}
