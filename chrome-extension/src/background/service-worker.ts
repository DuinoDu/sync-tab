import { getTabs, pushTabs } from '../lib/api';
import { getSettings, saveSettings, setPullStatus } from '../lib/storage';
import { getCurrentTabs, openTabs } from '../lib/tabs';
import type { DeviceInfo, TabInfo } from '../types';

const ALARM_NAME = 'atlas-sync-auto-push';

function choosePullTarget(devices: Array<DeviceInfo & { tabs?: TabInfo[] }>, currentDeviceId?: string) {
  const withTabs = devices.filter((device) => (device.tabs?.length ?? 0) > 0);
  if (withTabs.length === 0) {
    return null;
  }

  return withTabs.find((device) => device.id !== currentDeviceId) ?? withTabs[0];
}

async function scheduleAlarm() {
  const settings = await getSettings();
  await chrome.alarms.clear(ALARM_NAME);

  if (!settings.autoSync || !settings.apiToken || !settings.serverUrl) {
    return;
  }

  await chrome.alarms.create(ALARM_NAME, {
    periodInMinutes: Math.max(1, settings.syncIntervalMinutes),
  });
}

async function performSync() {
  const settings = await getSettings();

  if (!settings.serverUrl) {
    return { ok: false, message: 'Missing server URL. Please configure it in Options.' };
  }

  if (!settings.apiToken) {
    return { ok: false, message: 'Missing API token. Please login in Options first.' };
  }

  if (!settings.deviceId || !settings.deviceName) {
    return { ok: false, message: 'Missing device identity. Please reopen Options and save settings.' };
  }

  const tabs = await getCurrentTabs(settings.syncScope);

  await pushTabs(settings.serverUrl, settings.apiToken, {
    deviceId: settings.deviceId,
    deviceName: settings.deviceName,
    tabs,
  });

  return {
    ok: true,
    message: tabs.length > 0 ? `Synced ${tabs.length} tabs from ${settings.deviceName}.` : 'No syncable tabs found.',
  };
}

async function performPull() {
  await setPullStatus({
    kind: 'running',
    text: 'Pulling latest remote tabs...',
  });

  const settings = await getSettings();

  if (!settings.serverUrl) {
    const result = { ok: false, message: 'Missing server URL. Please configure it in Options.' };
    await setPullStatus({ kind: 'error', text: result.message });
    return result;
  }

  if (!settings.apiToken) {
    const result = { ok: false, message: 'Missing API token. Please login in Options first.' };
    await setPullStatus({ kind: 'error', text: result.message });
    return result;
  }

  const response = await getTabs(settings.serverUrl, settings.apiToken);
  console.info('[SyncTab] pull: fetched devices', response.devices.length);
  const target = choosePullTarget(response.devices, settings.deviceId);

  if (!target || !target.tabs?.length) {
    const result = { ok: false, message: 'No remote tabs available to pull.' };
    await setPullStatus({ kind: 'error', text: result.message });
    return result;
  }

  console.info('[SyncTab] pull: restoring tabs', {
    fromDeviceId: target.id,
    fromDeviceName: target.name,
    tabCount: target.tabs.length,
  });
  await openTabs(target.tabs, 'new-window');
  console.info('[SyncTab] pull: restore completed');

  const result = {
    ok: true,
    message: `Pulled ${target.tabs.length} tabs from ${target.name}.`,
  };
  await setPullStatus({ kind: 'success', text: result.message });
  return result;
}

chrome.runtime.onInstalled.addListener(() => {
  void getSettings().then(() => scheduleAlarm());
});

chrome.runtime.onStartup.addListener(() => {
  void scheduleAlarm();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) {
    void performSync();
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'sync-now') {
    void performSync()
      .then((result) => sendResponse(result))
      .catch((error) => sendResponse({ ok: false, message: error instanceof Error ? error.message : 'Unknown error' }));
    return true;
  }

  if (message?.type === 'pull-latest') {
    void performPull()
      .then((result) => sendResponse(result))
      .catch((error) => {
        console.error('[SyncTab] pull-latest failed', error);
        const message = error instanceof Error ? error.message : 'Unknown error';
        void setPullStatus({ kind: 'error', text: message });
        sendResponse({ ok: false, message });
      });

    return true;
  }

  if (message?.type === 'refresh-alarm') {
    void scheduleAlarm()
      .then(async () => {
        const settings = await getSettings();
        await saveSettings(settings);
        sendResponse({ ok: true });
      })
      .catch((error) => sendResponse({ ok: false, message: error instanceof Error ? error.message : 'Unknown error' }));
    return true;
  }

  return false;
});
