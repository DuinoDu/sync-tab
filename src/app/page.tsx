import Link from 'next/link';

const implemented = [
  '基于 App Router 的 Auth / Tabs / Devices API',
  'Prisma + SQLite 数据模型与初始化流程',
  'Bearer Token 鉴权、CORS 与设备归属校验',
  'Chrome Extension：Popup、Options、后台定时同步',
  '基础 Web Console：登录页与设备 Dashboard',
];

const capabilities = [
  '采集所有可同步标签页并全量推送',
  '按设备拉取远端标签并恢复到当前浏览器',
  '保存 server URL / token / device identity',
  '通过 chrome.alarms 做定时自动同步',
];

export default function HomePage() {
  return (
    <>
      <section className="grid feature-grid">
        <article className="card spotlight-card">
          <p className="eyebrow">Why it feels different</p>
          <h2>把“同步标签页”设计成一个有节奏感的操作台。</h2>
          <p>
            重点不只是接口齐全，而是让用户快速理解：当前连接到了哪个服务、哪些设备在线、最近一次同步发生在什么时候、下一步应该 push 还是 restore。
          </p>
          <div className="pill-row">
            <span className="pill">Operational</span>
            <span className="pill">Editorial</span>
            <span className="pill">Dark Console</span>
          </div>
        </article>

        <article className="card section-card">
          <p className="eyebrow">Quick start</p>
          <h2>五步起飞</h2>
          <ol className="step-list">
            <li>
              <span>复制环境变量</span>
              <code>cp .env.example .env</code>
            </li>
            <li>
              <span>安装依赖</span>
              <code>npm install</code>
            </li>
            <li>
              <span>初始化数据库</span>
              <code>npm run prisma:push</code>
            </li>
            <li>
              <span>启动服务</span>
              <code>npm run dev</code>
            </li>
            <li>
              <span>构建扩展</span>
              <code>npm run build:extension</code>
            </li>
          </ol>
          <div className="button-row">
            <Link className="button-link" href="/login">
              创建账号
            </Link>
            <Link className="button-link secondary" href="/dashboard">
              打开 Dashboard
            </Link>
          </div>
        </article>
      </section>

      <section className="grid two">
        <article className="card section-card">
          <p className="eyebrow">Implemented</p>
          <h2>已完成模块</h2>
          <div className="check-list">
            {implemented.map((item) => (
              <div className="check-item" key={item}>
                <span className="check-mark">●</span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </article>

        <article className="card section-card">
          <p className="eyebrow">Core capabilities</p>
          <h2>插件能做什么</h2>
          <div className="check-list compact">
            {capabilities.map((item) => (
              <div className="check-item" key={item}>
                <span className="check-mark amber">◆</span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="card code-card">
        <div className="inline-between section-heading-row">
          <div>
            <p className="eyebrow">Structure</p>
            <h2>项目骨架</h2>
          </div>
          <span className="pill">Monorepo-lite</span>
        </div>
        <pre>{`.
├── prisma/schema.prisma
├── src/app/api/...       # Next.js route handlers
├── src/app/login         # 登录/注册 Web UI
├── src/app/dashboard     # 设备与 tabs 管理界面
├── src/lib               # Prisma/Auth/校验工具
└── chrome-extension      # Manifest V3 + React + Vite/CRXJS`}</pre>
      </section>
    </>
  );
}
