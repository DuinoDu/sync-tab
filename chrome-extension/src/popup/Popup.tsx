import { useEffect, useMemo, useState } from 'react';

import { getDevices } from '../lib/api';
import { getPullStatus, getSettings, PULL_STATUS_KEY } from '../lib/storage';
import type { ExtensionSettings, OperationState } from '../types';

type RuntimeResponse = {
  ok: boolean;
  message?: string;
};

type LampState = 'online' | 'offline' | 'unknown';
type LoginState = 'logged-in' | 'logged-out' | 'checking';

function sendRuntimeMessage<T>(message: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      const runtimeError = chrome.runtime.lastError;
      if (runtimeError) {
        reject(new Error(runtimeError.message));
        return;
      }
      resolve(response as T);
    });
  });
}

export function Popup() {
  const [settings, setSettings] = useState<ExtensionSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: 'info' | 'error'; text: string }>({
    kind: 'info',
    text: 'Ready.',
  });
  const [serverState, setServerState] = useState<LampState>('unknown');
  const [loginState, setLoginState] = useState<LoginState>('checking');

  const configured = useMemo(
    () => Boolean(settings?.serverUrl && settings?.apiToken && settings?.deviceName),
    [settings],
  );

  useEffect(() => {
    void Promise.all([getSettings(), getPullStatus()]).then(([nextSettings, pullStatus]) => {
      setSettings(nextSettings);
      syncStatusWithPull(pullStatus);
    });
  }, []);

  function syncStatusWithPull(pullStatus: OperationState) {
    setStatus({
      kind: pullStatus.kind === 'error' ? 'error' : 'info',
      text: pullStatus.text,
    });
    setBusy(pullStatus.kind === 'running');
  }

  async function refreshHealth() {
    const nextSettings = await getSettings();
    setSettings(nextSettings);

    if (!nextSettings.serverUrl) {
      setServerState('offline');
      setLoginState('logged-out');
      return;
    }

    try {
      const response = await fetch(nextSettings.serverUrl, { method: 'GET' });
      setServerState(response.ok ? 'online' : 'offline');
    } catch {
      setServerState('offline');
      setLoginState('logged-out');
      return;
    }

    if (!nextSettings.apiToken) {
      setLoginState('logged-out');
      return;
    }

    setLoginState('checking');
    try {
      await getDevices(nextSettings.serverUrl, nextSettings.apiToken);
      setLoginState('logged-in');
    } catch {
      setLoginState('logged-out');
    }
  }

  useEffect(() => {
    if (settings) {
      void refreshHealth();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings?.serverUrl, settings?.apiToken]);

  useEffect(() => {
    function handleStorageChange(
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: 'sync' | 'local' | 'managed' | 'session',
    ) {
      if (areaName !== 'local') {
        return;
      }

      const pullStatusChange = changes[PULL_STATUS_KEY];
      if (!pullStatusChange?.newValue) {
        return;
      }

      syncStatusWithPull(pullStatusChange.newValue as OperationState);
    }

    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => chrome.storage.onChanged.removeListener(handleStorageChange);
  }, []);

  async function pushNow() {
    if (!settings) {
      setStatus({ kind: 'error', text: 'Settings are still loading.' });
      return;
    }

    if (!configured) {
      setStatus({ kind: 'error', text: 'Please finish setup in Config first.' });
      return;
    }

    setBusy(true);
    setStatus({ kind: 'info', text: 'Pushing current tabs...' });
    try {
      const response = await sendRuntimeMessage<RuntimeResponse>({ type: 'sync-now' });
      if (!response?.ok) {
        throw new Error(response?.message || 'Push failed.');
      }
      setStatus({ kind: 'info', text: response.message || 'Push completed.' });
      await refreshHealth();
    } catch (error) {
      setStatus({ kind: 'error', text: error instanceof Error ? error.message : 'Push failed.' });
    } finally {
      setBusy(false);
    }
  }

  async function pullLatest() {
    if (!settings) {
      setStatus({ kind: 'error', text: 'Settings are still loading.' });
      return;
    }

    if (!configured) {
      setStatus({ kind: 'error', text: 'Please finish setup in Config first.' });
      return;
    }

    setBusy(true);
    setStatus({ kind: 'info', text: 'Pulling latest remote tabs...' });
    try {
      const response = await sendRuntimeMessage<RuntimeResponse>({ type: 'pull-latest' });
      if (!response?.ok) {
        throw new Error(response?.message || 'Pull failed.');
      }
      setStatus({ kind: 'info', text: response.message || 'Pull completed.' });
      setBusy(false);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Pull failed.';
      if (message.includes('message port closed before a response was received')) {
        const latestStatus = await getPullStatus();
        syncStatusWithPull(latestStatus);
      } else {
        setStatus({ kind: 'error', text: message });
        setBusy(false);
      }
    }
  }

  return (
    <div className="panel">
      <section className="card">
        <div className="header-row">
          <div>
            <p className="brand">SyncTab</p>
            <h1>{settings?.deviceName || 'Chrome Device'}</h1>
          </div>
          <button className="secondary config-button" onClick={() => chrome.runtime.openOptionsPage()} type="button">
            Config
          </button>
        </div>

        <div className="indicator-list">
          <div className="indicator-item">
            <div className="indicator-main">
              <span className={`lamp ${serverState}`} />
              <span>Server</span>
            </div>
            <span className={`indicator-badge ${serverState}`}>{serverState === 'online' ? 'Connected' : serverState === 'offline' ? 'Offline' : 'Checking'}</span>
          </div>
          <div className="indicator-item">
            <div className="indicator-main">
              <span className={`lamp ${loginState === 'logged-in' ? 'online' : loginState === 'logged-out' ? 'offline' : 'unknown'}`} />
              <span>Login</span>
            </div>
            <span className={`indicator-badge ${loginState === 'logged-in' ? 'online' : loginState === 'logged-out' ? 'offline' : 'unknown'}`}>
              {loginState === 'logged-in' ? 'Logged in' : loginState === 'logged-out' ? 'Logged out' : 'Checking'}
            </span>
          </div>
        </div>

        <div className={`status ${status.kind === 'error' ? 'error' : ''}`}>{status.text}</div>

        <div className="actions">
          <button disabled={!configured || busy} onClick={() => void pushNow()} type="button">
            {busy ? 'Working...' : 'Push'}
          </button>
          <button disabled={!configured || busy} onClick={() => void pullLatest()} type="button">
            Pull
          </button>
        </div>
      </section>
    </div>
  );
}
