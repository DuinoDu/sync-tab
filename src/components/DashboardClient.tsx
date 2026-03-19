'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

import type { DeviceInfo, TabInfo } from '@/lib/types';

type DevicesResponse = {
  devices: DeviceInfo[];
  error?: string;
};

function formatDate(value: string | null | undefined) {
  if (!value) {
    return '未同步';
  }

  return new Intl.DateTimeFormat('zh-CN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function DashboardClient() {
  const [token, setToken] = useState('');
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [selectedTabs, setSelectedTabs] = useState<TabInfo[]>([]);
  const [status, setStatus] = useState<{ type: 'idle' | 'error' | 'success'; text: string }>({
    type: 'idle',
    text: '输入或加载 token 后可查看当前账号下的设备与标签页。',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('atlas-sync-token') || '';
    setToken(saved);
  }, []);

  const authorizedHeaders = useMemo(
    () => ({
      Authorization: `Bearer ${token}`,
    }),
    [token],
  );

  const refreshDevices = useCallback(async () => {
    if (!token) {
      setStatus({ type: 'error', text: '请先登录或在下方填入 token。' });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/devices', {
        headers: authorizedHeaders,
      });
      const data = (await response.json()) as DevicesResponse;

      if (!response.ok) {
        throw new Error(data.error || '获取设备失败');
      }

      setDevices(data.devices);
      setStatus({ type: 'success', text: `已加载 ${data.devices.length} 台设备。` });
    } catch (error) {
      setStatus({ type: 'error', text: error instanceof Error ? error.message : '未知错误' });
    } finally {
      setLoading(false);
    }
  }, [authorizedHeaders, token]);

  useEffect(() => {
    if (token) {
      void refreshDevices();
    }
  }, [refreshDevices, token]);

  async function loadTabs(deviceId: string) {
    if (!token) {
      setStatus({ type: 'error', text: '缺少 token。' });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`/api/tabs?deviceId=${encodeURIComponent(deviceId)}`, {
        headers: authorizedHeaders,
      });
      const data = (await response.json()) as { devices: Array<DeviceInfo & { tabs?: TabInfo[] }>; error?: string };

      if (!response.ok) {
        throw new Error(data.error || '获取标签页失败');
      }

      const device = data.devices[0];
      setSelectedDeviceId(deviceId);
      setSelectedTabs(device?.tabs || []);
      setStatus({ type: 'success', text: `已加载 ${device?.tabs?.length ?? 0} 个标签页。` });
    } catch (error) {
      setStatus({ type: 'error', text: error instanceof Error ? error.message : '未知错误' });
    } finally {
      setLoading(false);
    }
  }

  async function renameDevice(deviceId: string) {
    const nextName = window.prompt('输入新的设备名称');
    if (!nextName) {
      return;
    }

    try {
      const response = await fetch(`/api/devices/${encodeURIComponent(deviceId)}`, {
        method: 'PUT',
        headers: {
          ...authorizedHeaders,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: nextName }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error || '重命名失败');
      }
      setStatus({ type: 'success', text: '设备名称已更新。' });
      await refreshDevices();
      if (selectedDeviceId === deviceId) {
        await loadTabs(deviceId);
      }
    } catch (error) {
      setStatus({ type: 'error', text: error instanceof Error ? error.message : '未知错误' });
    }
  }

  async function deleteDevice(deviceId: string) {
    if (!window.confirm('确认删除该设备及其全部 tabs？')) {
      return;
    }

    try {
      const response = await fetch(`/api/devices/${encodeURIComponent(deviceId)}`, {
        method: 'DELETE',
        headers: authorizedHeaders,
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(data.error || '删除失败');
      }
      if (selectedDeviceId === deviceId) {
        setSelectedDeviceId(null);
        setSelectedTabs([]);
      }
      setStatus({ type: 'success', text: '设备已删除。' });
      await refreshDevices();
    } catch (error) {
      setStatus({ type: 'error', text: error instanceof Error ? error.message : '未知错误' });
    }
  }

  const selectedDevice = devices.find((device) => device.id === selectedDeviceId) ?? null;

  return (
    <div className="grid dashboard-grid">
      <section className="card spotlight-card dashboard-banner">
        <div className="inline-between section-heading-row">
          <div>
            <p className="eyebrow">Console</p>
            <h2>设备同步总览</h2>
          </div>
          <span className="pill">{loading ? 'syncing' : 'live view'}</span>
        </div>
        <div className="stats-grid">
          <div className="metric-card">
            <span className="metric-label">Devices</span>
            <strong>{devices.length}</strong>
          </div>
          <div className="metric-card">
            <span className="metric-label">Selected Tabs</span>
            <strong>{selectedTabs.length}</strong>
          </div>
          <div className="metric-card">
            <span className="metric-label">Token</span>
            <strong>{token ? 'Loaded' : 'Missing'}</strong>
          </div>
        </div>
      </section>

      <section className="card section-card">
        <div className="inline-between section-heading-row">
          <div>
            <p className="eyebrow">Authorization</p>
            <h2>Console Token</h2>
          </div>
          <button className="secondary" onClick={() => localStorage.removeItem('atlas-sync-token')} type="button">
            清除本地 Token
          </button>
        </div>
        <div className="grid two align-end">
          <label>
            API Token
            <input
              value={token}
              onChange={(event) => {
                const nextToken = event.target.value;
                setToken(nextToken);
                localStorage.setItem('atlas-sync-token', nextToken);
              }}
              placeholder="Bearer token"
            />
          </label>
          <div className="button-row">
            <button disabled={loading} onClick={() => void refreshDevices()} type="button">
              {loading ? '加载中...' : '刷新设备列表'}
            </button>
          </div>
        </div>
        <div className={`status ${status.type === 'error' ? 'error' : status.type === 'success' ? 'success' : ''}`}>{status.text}</div>
      </section>

      <section className="grid dashboard-columns">
        <article className="card section-card">
          <div className="inline-between section-heading-row">
            <div>
              <p className="eyebrow">Devices</p>
              <h2>远端设备</h2>
            </div>
            <span className="pill muted">{devices.length} connected</span>
          </div>
          <div className="data-list">
            {devices.length === 0 ? <p className="empty-state">暂无设备。</p> : null}
            {devices.map((device) => (
              <div className={`data-item ${selectedDeviceId === device.id ? 'active' : ''}`} key={device.id}>
                <header>
                  <div>
                    <h3>{device.name}</h3>
                    <p>
                      <small className="mono">{device.id}</small>
                    </p>
                  </div>
                  <strong>{device.tabCount ?? 0} tabs</strong>
                </header>
                <p>最近同步：{formatDate(device.lastSync)}</p>
                <div className="button-row">
                  <button onClick={() => void loadTabs(device.id)} type="button">
                    查看 Tabs
                  </button>
                  <button className="secondary" onClick={() => void renameDevice(device.id)} type="button">
                    重命名
                  </button>
                  <button className="danger" onClick={() => void deleteDevice(device.id)} type="button">
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="card section-card">
          <div className="inline-between section-heading-row">
            <div>
              <p className="eyebrow">Tabs</p>
              <h2>{selectedDevice ? selectedDevice.name : '选择设备查看标签详情'}</h2>
            </div>
            {selectedDevice ? <span className="pill">{selectedTabs.length} tabs</span> : null}
          </div>
          <div className="data-list">
            {selectedDeviceId === null ? <p className="empty-state">从左侧选择一台设备查看详情。</p> : null}
            {selectedTabs.map((tab, index) => (
              <div className="data-item tab-item" key={`${tab.url}-${index}`}>
                <div className="tab-topline">
                  <h3>{tab.title || 'Untitled tab'}</h3>
                  <span className={`pill ${tab.pinned ? '' : 'muted'}`}>{tab.pinned ? 'Pinned' : 'Normal'}</span>
                </div>
                <p>
                  <a className="tab-link" href={tab.url} rel="noreferrer" target="_blank">
                    {tab.url}
                  </a>
                </p>
                <p>
                  window {tab.windowId ?? '-'} · index {tab.tabIndex ?? '-'}
                </p>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
