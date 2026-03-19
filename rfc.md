# Chrome Tab 跨设备同步方案（Atlas Sync Tab）

## 一、项目概述

开发一套 **Chrome Extension + Next.js Web Service** 系统，实现跨设备 Chrome Tab 同步：采集、上传、拉取、恢复。

## 二、技术栈

| 组件 | 技术选型 | 说明 |
|------|----------|------|
| **Web Service** | Next.js 14+ (App Router) + TypeScript | API Routes 作为后端，兼可提供 Web 管理界面 |
| **ORM** | Prisma | 类型安全的数据库访问 |
| **数据库** | SQLite（开发/轻量部署）/ PostgreSQL（生产） | Prisma 无缝切换 |
| **认证** | NextAuth.js 或 简单 JWT token | 插件场景以 Bearer Token 为主 |
| **Chrome Extension** | Manifest V3 + TypeScript + Vite/CRXJS | 现代化构建工具链 |
| **部署** | Vercel / Docker + VPS | Next.js 原生适配 Vercel |

## 三、系统架构

```
┌──────────────────┐         ┌─────────────────────────────────┐         ┌──────────────────┐
│  Device A         │         │       Next.js Application       │         │  Device B         │
│  Chrome Extension │──push─▶│                                 │◀──pull──│  Chrome Extension │
│                   │         │  ┌───────────┐ ┌─────────────┐ │         │                   │
│  tabs.query()     │         │  │ API Routes│ │  Web UI     │ │         │  tabs.create()    │
│                   │         │  │ /api/tabs │ │  (可选)     │ │         │                   │
└──────────────────┘         │  └─────┬─────┘ └─────────────┘ │         └──────────────────┘
                              │        │                        │
                              │  ┌─────▼─────┐                 │
                              │  │  Prisma    │                 │
                              │  │  + SQLite  │                 │
                              │  └───────────┘                 │
                              └─────────────────────────────────┘
```

## 四、Next.js 项目结构

```
tab-sync/
├── prisma/
│   └── schema.prisma              # 数据模型定义
│
├── src/
│   ├── app/
│   │   ├── layout.tsx             # 全局布局
│   │   ├── page.tsx               # 首页（Web 管理面板，可选）
│   │   ├── login/
│   │   │   └── page.tsx           # 登录页（可选 Web UI）
│   │   └── dashboard/
│   │       └── page.tsx           # 设备/Tab 管理面板（可选）
│   │
│   ├── api/                       # ===== API Routes（核心后端）=====
│   │   ├── auth/
│   │   │   ├── register/
│   │   │   │   └── route.ts       # POST /api/auth/register
│   │   │   └── login/
│   │   │       └── route.ts       # POST /api/auth/login
│   │   ├── tabs/
│   │   │   ├── route.ts           # GET + POST /api/tabs
│   │   │   └── [deviceId]/
│   │   │       └── route.ts       # GET + DELETE /api/tabs/:deviceId
│   │   └── devices/
│   │       ├── route.ts           # GET /api/devices
│   │       └── [deviceId]/
│   │           └── route.ts       # PUT + DELETE /api/devices/:deviceId
│   │
│   ├── lib/
│   │   ├── prisma.ts              # Prisma Client 单例
│   │   ├── auth.ts                # Token 生成/验证工具
│   │   └── types.ts               # 共享 TypeScript 类型
│   │
│   └── middleware.ts              # API 认证中间件
│
├── package.json
├── tsconfig.json
├── next.config.js
└── .env                           # DATABASE_URL, JWT_SECRET 等
```

## 五、数据模型（Prisma Schema）

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"            // 生产切换为 "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id        Int      @id @default(autoincrement())
  email     String   @unique
  password  String                // bcrypt hashed
  apiToken  String   @unique @map("api_token")
  devices   Device[]
  createdAt DateTime @default(now()) @map("created_at")

  @@map("users")
}

model Device {
  id        String   @id @default(uuid())
  userId    Int      @map("user_id")
  name      String
  lastSync  DateTime? @map("last_sync")
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  tabs      Tab[]
  createdAt DateTime @default(now()) @map("created_at")

  @@map("devices")
}

model Tab {
  id         Int      @id @default(autoincrement())
  deviceId   String   @map("device_id")
  url        String
  title      String?
  faviconUrl String?  @map("favicon_url")
  pinned     Boolean  @default(false)
  windowId   Int?     @map("window_id")
  tabIndex   Int?     @map("tab_index")
  device     Device   @relation(fields: [deviceId], references: [id], onDelete: Cascade)
  syncedAt   DateTime @default(now()) @map("synced_at")

  @@map("tabs")
}
```

## 六、API 设计

### 认证

所有 `/api/tabs` 和 `/api/devices` 接口通过 `middleware.ts` 拦截，验证 `Authorization: Bearer <apiToken>` 请求头。

### Endpoints

| Method | Endpoint | Request Body / Params | Response | 说明 |
|--------|----------|----------------------|----------|------|
| `POST` | `/api/auth/register` | `{ email, password, deviceName? }` | `{ apiToken, userId }` | 注册并返回 token |
| `POST` | `/api/auth/login` | `{ email, password }` | `{ apiToken, userId }` | 登录 |
| `POST` | `/api/tabs` | `{ deviceId, deviceName, tabs: Tab[] }` | `{ success, tabCount }` | 上传 tabs（全量覆盖该设备） |
| `GET` | `/api/tabs` | Query: `?deviceId=xxx` (可选) | `{ devices: [{ id, name, lastSync, tabs }] }` | 获取所有/指定设备 tabs |
| `DELETE` | `/api/tabs/[deviceId]` | - | `{ success }` | 清除指定设备 tabs |
| `GET` | `/api/devices` | - | `{ devices: [{ id, name, lastSync, tabCount }] }` | 设备列表 |
| `PUT` | `/api/devices/[deviceId]` | `{ name }` | `{ success }` | 改设备名 |
| `DELETE` | `/api/devices/[deviceId]` | - | `{ success }` | 删除设备及其 tabs |

### POST /api/tabs 请求示例

```typescript
// Request Body 类型
interface PushTabsRequest {
  deviceId: string;
  deviceName: string;
  tabs: {
    url: string;
    title?: string;
    faviconUrl?: string;
    pinned: boolean;
    windowId: number;
    tabIndex: number;
  }[];
}
```

### 核心 Route Handler 伪代码

```typescript
// src/api/tabs/route.ts
import { prisma } from '@/lib/prisma';
import { getUserFromToken } from '@/lib/auth';

export async function POST(req: Request) {
  const user = await getUserFromToken(req);
  const { deviceId, deviceName, tabs } = await req.json();

  // Upsert device
  await prisma.device.upsert({
    where: { id: deviceId },
    create: { id: deviceId, userId: user.id, name: deviceName },
    update: { name: deviceName, lastSync: new Date() },
  });

  // Transaction: 删旧 tabs → 插入新 tabs
  await prisma.$transaction([
    prisma.tab.deleteMany({ where: { deviceId } }),
    prisma.tab.createMany({ data: tabs.map(t => ({ ...t, deviceId })) }),
  ]);

  return Response.json({ success: true, tabCount: tabs.length });
}

export async function GET(req: Request) {
  const user = await getUserFromToken(req);
  const { searchParams } = new URL(req.url);
  const deviceId = searchParams.get('deviceId');

  const devices = await prisma.device.findMany({
    where: { userId: user.id, ...(deviceId ? { id: deviceId } : {}) },
    include: { tabs: true },
  });

  return Response.json({ devices });
}
```

## 七、Chrome Extension 结构

```
chrome-extension/
├── src/
│   ├── manifest.ts                # CRXJS manifest 配置
│   ├── popup/
│   │   ├── Popup.tsx              # React Popup 组件
│   │   ├── index.tsx              # 入口
│   │   └── popup.css
│   ├── options/
│   │   ├── Options.tsx            # 设置页（Server URL, Login）
│   │   └── index.tsx
│   ├── background/
│   │   └── service-worker.ts      # 后台 Service Worker
│   ├── lib/
│   │   ├── api.ts                 # 封装与 server 的 HTTP 通信
│   │   ├── tabs.ts                # chrome.tabs 操作封装
│   │   └── storage.ts             # chrome.storage 封装
│   └── types/
│       └── index.ts               # 共享类型（可与 server 共用）
├── vite.config.ts
├── tsconfig.json
└── package.json
```

### Extension 核心逻辑

```typescript
// lib/tabs.ts — 采集当前打开的 tabs
export async function getCurrentTabs(): Promise<TabInfo[]> {
  const tabs = await chrome.tabs.query({});
  return tabs
    .filter(tab => tab.url && !tab.url.startsWith('chrome://'))
    .map(tab => ({
      url: tab.url!,
      title: tab.title || '',
      faviconUrl: tab.favIconUrl || '',
      pinned: tab.pinned || false,
      windowId: tab.windowId,
      tabIndex: tab.index,
    }));
}

// lib/tabs.ts — 在目标设备打开 tabs
export async function openTabs(tabs: TabInfo[], mode: 'current' | 'new-window') {
  if (mode === 'new-window') {
    const urls = tabs.map(t => t.url);
    await chrome.windows.create({ url: urls.slice(0, 20) }); // 分批，避免卡顿
    for (let i = 20; i < urls.length; i += 20) {
      await chrome.windows.create({ url: urls.slice(i, i + 20) });
    }
  } else {
    for (const tab of tabs) {
      await chrome.tabs.create({ url: tab.url, pinned: tab.pinned });
    }
  }
}
```

## 八、共享类型（Monorepo 或复制）

```typescript
// types/index.ts — Extension 和 Server 共用
export interface TabInfo {
  url: string;
  title?: string;
  faviconUrl?: string;
  pinned: boolean;
  windowId: number;
  tabIndex: number;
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
```

## 九、开发阶段

| 阶段 | 内容 | 预估时间 |
|------|------|----------|
| **Phase 1** | Next.js 项目初始化 + Prisma Schema + API Routes（auth + tabs + devices） | 1 天 |
| **Phase 2** | Chrome Extension 核心（push / pull / popup UI） | 1-2 天 |
| **Phase 3** | Extension Options 页（登录/注册、Server 配置、设备命名） | 0.5 天 |
| **Phase 4** | Next.js Web Dashboard（可选，可在浏览器中查看管理所有设备的 tabs） | 1 天 |
| **Phase 5** | 联调 & 端到端测试 | 0.5 天 |
| **Phase 6（可选）** | 自动同步（chrome.alarms）、Tab Groups、WebSocket 实时推送 | 1-2 天 |

## 十、关键注意事项

1. **Next.js API Routes 替代独立后端**：利用 App Router 的 `route.ts` 即可实现完整 REST API，无需额外 Express/Fastify
2. **Prisma 单例**：Next.js 开发模式下热重载会导致多实例，需用全局单例模式（`global.prisma`）
3. **CORS 处理**：Chrome Extension 从 `chrome-extension://` 发请求到 Next.js server，需在 `middleware.ts` 或 `next.config.js` 中配置 CORS headers
4. **Manifest V3 Service Worker 生命周期**：不持久化，长任务需用 `chrome.alarms` 定时触发
5. **Vercel 部署注意**：SQLite 不适用于 Vercel Serverless（无持久文件系统），生产需切换 PostgreSQL（Vercel Postgres / Supabase / Neon）

## 十一、可选增强功能

- **Tab Groups 同步**：利用 `chrome.tabGroups` API 同步 Tab 分组信息（标题、颜色）
- **定时自动同步**：通过 `chrome.alarms` API 定期 push
- **历史快照**：server 端保留每次 push 的历史记录，支持回溯
- **WebSocket 实时推送**：当一台设备 push 后，其他在线设备实时收到通知
- **导入导出**：支持 JSON 文件导入导出，兼容离线场景
