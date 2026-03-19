'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import type { AuthResponse } from '@/lib/types';

const initialRegisterState = {
  email: '',
  password: '',
  deviceName: '',
};

const initialLoginState = {
  email: '',
  password: '',
};

export function AuthPanel() {
  const router = useRouter();
  const [registerForm, setRegisterForm] = useState(initialRegisterState);
  const [loginForm, setLoginForm] = useState(initialLoginState);
  const [status, setStatus] = useState<{ type: 'idle' | 'error' | 'success'; text: string }>({
    type: 'idle',
    text: '注册或登录成功后，token 会保存在当前浏览器 localStorage，随后可直接打开 Dashboard。',
  });
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<'register' | 'login' | null>(null);

  const tokenPreview = useMemo(() => (token ? `${token.slice(0, 10)}…${token.slice(-8)}` : null), [token]);

  async function submit(path: string, payload: Record<string, string>, mode: 'register' | 'login') {
    setLoading(mode);
    setStatus({ type: 'idle', text: '正在请求接口...' });

    try {
      const response = await fetch(path, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as AuthResponse & { error?: string };

      if (!response.ok) {
        throw new Error(data.error || '请求失败');
      }

      localStorage.setItem('atlas-sync-token', data.apiToken);
      localStorage.setItem('atlas-sync-user-id', String(data.userId));
      setToken(data.apiToken);
      setStatus({ type: 'success', text: '认证成功，已保存 token。正在跳转 Dashboard...' });
      router.push('/dashboard');
      router.refresh();
    } catch (error) {
      setStatus({
        type: 'error',
        text: error instanceof Error ? error.message : '未知错误',
      });
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="grid auth-grid">
      <section className="card info-card">
        <p className="eyebrow">Authentication</p>
        <h2>先建立身份，再进入同步控制台。</h2>
        <p>
          这里的核心不是 session，而是插件和 Web Console 共用的一枚 API token。注册后即可在 Dashboard 与 Chrome Extension 之间流转使用。
        </p>
        <div className="check-list compact">
          <div className="check-item">
            <span className="check-mark">●</span>
            <span>Token 保存在 localStorage，方便立刻进入 Dashboard</span>
          </div>
          <div className="check-item">
            <span className="check-mark amber">◆</span>
            <span>Chrome Extension Options 也可直接复用同一 token</span>
          </div>
          <div className="check-item">
            <span className="check-mark">●</span>
            <span>设备名称可作为首次注册时的初始 identity</span>
          </div>
        </div>
      </section>

      <section className="card section-card">
        <p className="eyebrow">Create account</p>
        <h2>注册</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit('/api/auth/register', registerForm, 'register');
          }}
        >
          <label>
            Email
            <input
              value={registerForm.email}
              onChange={(event) => setRegisterForm((current) => ({ ...current, email: event.target.value }))}
              placeholder="you@example.com"
              type="email"
              required
            />
          </label>
          <label>
            Password
            <input
              value={registerForm.password}
              onChange={(event) => setRegisterForm((current) => ({ ...current, password: event.target.value }))}
              placeholder="至少 8 位"
              type="password"
              minLength={8}
              required
            />
          </label>
          <label>
            Device Name（可选）
            <input
              value={registerForm.deviceName}
              onChange={(event) => setRegisterForm((current) => ({ ...current, deviceName: event.target.value }))}
              placeholder="My MacBook"
            />
          </label>
          <button disabled={loading !== null} type="submit">
            {loading === 'register' ? '注册中...' : '注册并获取 Token'}
          </button>
        </form>
      </section>

      <section className="card section-card">
        <p className="eyebrow">Return access</p>
        <h2>登录</h2>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void submit('/api/auth/login', loginForm, 'login');
          }}
        >
          <label>
            Email
            <input
              value={loginForm.email}
              onChange={(event) => setLoginForm((current) => ({ ...current, email: event.target.value }))}
              placeholder="you@example.com"
              type="email"
              required
            />
          </label>
          <label>
            Password
            <input
              value={loginForm.password}
              onChange={(event) => setLoginForm((current) => ({ ...current, password: event.target.value }))}
              placeholder="输入已有密码"
              type="password"
              required
            />
          </label>
          <button disabled={loading !== null} type="submit">
            {loading === 'login' ? '登录中...' : '登录'}
          </button>
        </form>
      </section>

      <section className="card status-card" style={{ gridColumn: '1 / -1' }}>
        <div className="inline-between section-heading-row">
          <div>
            <p className="eyebrow">Status</p>
            <h2>认证状态</h2>
          </div>
          {tokenPreview ? <span className="pill">token ready</span> : <span className="pill muted">waiting</span>}
        </div>
        <div className={`status ${status.type === 'error' ? 'error' : status.type === 'success' ? 'success' : ''}`}>
          {status.text}
        </div>
        {tokenPreview ? (
          <div className="token-box">
            <span className="token-label">当前 token</span>
            <small className="mono">{tokenPreview}</small>
          </div>
        ) : null}
      </section>
    </div>
  );
}
