import type { SyncScope, TabInfo } from '../types';

const blockedPrefixes = ['chrome://', 'chrome-extension://', 'edge://', 'about:'];

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function getCurrentTabs(scope: SyncScope = 'all-windows'): Promise<TabInfo[]> {
  const tabs = await chrome.tabs.query(scope === 'current-window' ? { currentWindow: true } : {});

  return tabs
    .filter((tab) => tab.url && !blockedPrefixes.some((prefix) => tab.url?.startsWith(prefix)))
    .map((tab) => ({
      url: tab.url!,
      title: tab.title || '',
      faviconUrl: tab.favIconUrl || '',
      pinned: Boolean(tab.pinned),
      windowId: tab.windowId,
      tabIndex: tab.index,
    }));
}

function groupTabsByWindow(tabs: TabInfo[]) {
  const groups = new Map<number | string, TabInfo[]>();

  for (const tab of tabs) {
    const key = tab.windowId ?? 'default';
    const existing = groups.get(key) ?? [];
    existing.push(tab);
    groups.set(key, existing);
  }

  return [...groups.values()].map((group) =>
    [...group].sort((left, right) => (left.tabIndex ?? 0) - (right.tabIndex ?? 0)),
  );
}

async function openTabsInNewWindow(tabGroup: TabInfo[]) {
  const [firstTab, ...restTabs] = tabGroup;
  if (!firstTab) {
    return;
  }

  const createdWindow = await chrome.windows.create({
    url: firstTab.url,
  });

  const createdTabs = createdWindow.tabs ?? [];
  const firstCreatedTab = createdTabs[0];
  const createdWindowId = createdWindow.id;

  if (!createdWindowId) {
    throw new Error('Failed to create browser window for pulled tabs.');
  }

  if (firstCreatedTab?.id && firstTab.pinned) {
    await chrome.tabs.update(firstCreatedTab.id, { pinned: true });
  }

  await sleep(180);

  for (const tab of restTabs) {
    let lastError: unknown;

    for (const retryDelay of [0, 180, 450]) {
      if (retryDelay > 0) {
        await sleep(retryDelay);
      }

      try {
        await chrome.tabs.create({
          windowId: createdWindowId,
          url: tab.url,
          pinned: tab.pinned,
          active: false,
        });
        lastError = undefined;
        break;
      } catch (error) {
        lastError = error;
      }
    }

    if (lastError) {
      throw lastError;
    }

    await sleep(60);
  }
}

export async function openTabs(tabs: TabInfo[], mode: 'current' | 'new-window') {
  if (tabs.length === 0) {
    return;
  }

  if (mode === 'new-window') {
    const groups = groupTabsByWindow(tabs);

    for (const group of groups) {
      await openTabsInNewWindow(group);
    }
    return;
  }

  for (const tab of tabs) {
    await chrome.tabs.create({ url: tab.url, pinned: tab.pinned });
  }
}
