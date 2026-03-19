import { useEffect, useState } from 'react';

import { login, register } from '../lib/api';
import { getSettings, saveSettings } from '../lib/storage';
import type { ExtensionSettings } from '../types';

export function Options() {
  const [settings, setSettings] = useState<ExtensionSettings | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState<'save' | 'login' | 'register' | null>(null);
  const [status, setStatus] = useState<{ kind: 'info' | 'error'; text: string }>({ kind: 'info', text: 'Configure your server and sign in.' });

  useEffect(() => {
    void getSettings().then((value) => {
      setSettings(value);
      setEmail(value.email);
    });
  }, []);

  async function persist(partial: Partial<ExtensionSettings>, message = 'Settings saved.') {
    setLoading('save');
    try {
      const next = await saveSettings(partial);
      setSettings(next);
      setStatus({ kind: 'info', text: message });
      await chrome.runtime.sendMessage({ type: 'refresh-alarm' });
    } catch (error) {
      setStatus({ kind: 'error', text: error instanceof Error ? error.message : 'Failed to save settings.' });
    } finally {
      setLoading(null);
    }
  }

  async function authenticate(mode: 'login' | 'register') {
    if (!settings) {
      return;
    }

    setLoading(mode);
    try {
      const response =
        mode === 'login'
          ? await login(settings.serverUrl, email, password)
          : await register(settings.serverUrl, email, password, settings.deviceName);

      const next = await saveSettings({
        email,
        apiToken: response.apiToken,
      });
      setSettings(next);
      setStatus({ kind: 'info', text: `${mode === 'login' ? 'Login' : 'Registration'} succeeded. Token saved.` });
      await chrome.runtime.sendMessage({ type: 'refresh-alarm' });
    } catch (error) {
      setStatus({ kind: 'error', text: error instanceof Error ? error.message : 'Authentication failed.' });
    } finally {
      setLoading(null);
    }
  }

  if (!settings) {
    return (
      <div className="wrapper">
        <div className="card">Loading…</div>
      </div>
    );
  }

  return (
    <div className="wrapper">
      <section className="card hero-card">
        <div className="hero-topline">
          <span className="eyebrow">SyncTab / Options</span>
          <span className={`pill ${settings.apiToken ? '' : 'muted'}`}>{settings.apiToken ? 'token ready' : 'needs login'}</span>
        </div>
        <h1>Configure the extension like a control surface.</h1>
        <p className="lede">Keep the server, device identity, and auth state visible so push / pull operations feel deliberate and reliable.</p>
        <div className={`status ${status.kind === 'error' ? 'error' : ''}`}>{status.text}</div>
      </section>

      <section className="card">
        <div className="section-topline">
          <div>
            <span className="eyebrow">Connection</span>
            <h2>Server & device</h2>
          </div>
          <span className="pill muted">MV3 profile</span>
        </div>
        <div className="grid two">
          <label>
            Server URL
            <input
              value={settings.serverUrl}
              onChange={(event) => setSettings((current) => (current ? { ...current, serverUrl: event.target.value } : current))}
              placeholder="http://localhost:3000"
            />
          </label>
          <label>
            Device name
            <input
              value={settings.deviceName}
              onChange={(event) => setSettings((current) => (current ? { ...current, deviceName: event.target.value } : current))}
              placeholder="My MacBook"
            />
          </label>
          <label>
            Device ID
            <input disabled value={settings.deviceId} />
          </label>
          <label>
            Sync interval (minutes)
            <input
              min={1}
              type="number"
              value={settings.syncIntervalMinutes}
              onChange={(event) =>
                setSettings((current) =>
                  current
                    ? {
                        ...current,
                        syncIntervalMinutes: Number(event.target.value) || 1,
                      }
                    : current,
                )
              }
            />
          </label>
          <label>
            Sync scope
            <select
              value={settings.syncScope}
              onChange={(event) =>
                setSettings((current) =>
                  current
                    ? {
                        ...current,
                        syncScope: event.target.value as ExtensionSettings['syncScope'],
                      }
                    : current,
                )
              }
            >
              <option value="current-window">Current window</option>
              <option value="all-windows">All windows</option>
            </select>
          </label>
        </div>
        <label className="toggle-row">
          <input
            checked={settings.autoSync}
            onChange={(event) => setSettings((current) => (current ? { ...current, autoSync: event.target.checked } : current))}
            type="checkbox"
          />
          <span>Enable automatic sync with chrome.alarms</span>
        </label>
        <div className="row">
          <button
            disabled={loading !== null}
            onClick={() =>
              void persist(
                {
                  serverUrl: settings.serverUrl,
                  deviceName: settings.deviceName,
                  autoSync: settings.autoSync,
                  syncIntervalMinutes: settings.syncIntervalMinutes,
                  syncScope: settings.syncScope,
                },
                'Settings saved.',
              )
            }
            type="button"
          >
            {loading === 'save' ? 'Saving…' : 'Save settings'}
          </button>
        </div>
      </section>

      <section className="card">
        <div className="section-topline">
          <div>
            <span className="eyebrow">Authentication</span>
            <h2>Account</h2>
          </div>
          <span className="pill">extension token</span>
        </div>
        <div className="grid two">
          <label>
            Email
            <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" type="email" />
          </label>
          <label>
            Password
            <input value={password} onChange={(event) => setPassword(event.target.value)} placeholder="at least 8 chars" type="password" />
          </label>
          <label className="full-width">
            API token
            <input disabled value={settings.apiToken} />
          </label>
        </div>
        <div className="row">
          <button disabled={loading !== null} onClick={() => void authenticate('login')} type="button">
            {loading === 'login' ? 'Logging in…' : 'Login'}
          </button>
          <button className="secondary" disabled={loading !== null} onClick={() => void authenticate('register')} type="button">
            {loading === 'register' ? 'Registering…' : 'Register'}
          </button>
        </div>
      </section>
    </div>
  );
}
