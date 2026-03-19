# SyncTab

跨设备 Chrome Tab 同步项目，包含：

- Next.js App Router Web Service
- Prisma + SQLite 数据层
- Manifest V3 Chrome Extension（React + Vite/CRXJS）

## 本地启动

```bash
cp .env.example .env
npm install
npm run prisma:push
npm run dev
```

另开一个终端构建插件：

```bash
npm run build:extension
```

然后在 Chrome 中加载 `chrome-extension/dist` 作为解压后的扩展程序。
