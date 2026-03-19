import type { ManifestV3Export } from '@crxjs/vite-plugin';

const manifest: ManifestV3Export = {
  manifest_version: 3,
  name: 'SyncTab',
  version: '0.1.0',
  description: 'Sync Chrome tabs across devices with a Next.js backend.',
  permissions: ['tabs', 'storage', 'alarms'],
  host_permissions: ['<all_urls>'],
  icons: {
    16: 'icons/icon16.png',
    32: 'icons/icon32.png',
    48: 'icons/icon48.png',
    128: 'icons/icon128.png',
  },
  background: {
    service_worker: 'src/background/service-worker.ts',
    type: 'module',
  },
  action: {
    default_popup: 'src/popup/index.html',
    default_title: 'SyncTab',
    default_icon: {
      16: 'icons/icon16.png',
      32: 'icons/icon32.png',
    },
  },
  options_page: 'src/options/index.html',
};

export default manifest;
