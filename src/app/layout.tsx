import Image from 'next/image';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';

import './globals.css';

export const metadata: Metadata = {
  title: 'SyncTab',
  description: 'Chrome tab sync service built with Next.js + Prisma + Chrome Extension.',
  icons: {
    icon: '/synctab-dog-logo-a.svg',
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <main>
          <div className="page-shell">
            <header className="hero hero-frame">
              <div className="hero-grid">
                <div className="masthead">
                  <div className="brand-lockup">
                    <Image alt="SyncTab dog logo" className="brand-logo" height={56} src="/synctab-dog-logo-a.svg" width={56} />
                    <div>
                      <p className="eyebrow">SyncTab / Control Surface</p>
                      <h1>给跨设备标签同步一套更像产品的界面。</h1>
                    </div>
                  </div>
                  <p className="lede">
                    一个偏 editorial × control-room 的界面语言：深色氛围、信息分层、强调同步动作与设备状态，而不是普通后台表格。
                  </p>
                </div>
                <div className="hero-aside">
                  <div className="stat-card">
                    <span className="stat-label">Stack</span>
                    <strong>Next.js · Prisma · MV3</strong>
                  </div>
                  <div className="stat-card">
                    <span className="stat-label">Core Loop</span>
                    <strong>Capture → Push → Pull → Restore</strong>
                  </div>
                  <div className="stat-card">
                    <span className="stat-label">Surfaces</span>
                    <strong>Web Console + Chrome Extension</strong>
                  </div>
                </div>
              </div>
              <div className="inline-between nav-strip">
                <nav className="button-row">
                  <Link className="button-link secondary" href="/">
                    首页
                  </Link>
                  <Link className="button-link secondary" href="/login">
                    登录 / 注册
                  </Link>
                  <Link className="button-link" href="/dashboard">
                    Dashboard
                  </Link>
                </nav>
                <p className="nav-note">Designed as an operational dashboard, not a default CRUD panel.</p>
              </div>
            </header>
            {children}
          </div>
        </main>
      </body>
    </html>
  );
}
