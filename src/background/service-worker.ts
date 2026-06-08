import { getSettings, resolveEffectiveSettings, setSettings, setSiteProfile, getAllSites, exportStore } from '../core/storage';
import type { Settings, SiteProfile } from '../core/types';
import type { Message } from '../shared/messages';

const isChrome = typeof chrome !== 'undefined' && !!chrome.runtime;

async function broadcastApply(settings: Settings): Promise<void> {
  if (!isChrome) return;
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (!tab.id) continue;
    try {
      await chrome.tabs.sendMessage(tab.id, { kind: 'apply', settings } satisfies Message);
    } catch {
      // tab may not have content script
    }
  }
}

async function broadcastDisable(): Promise<void> {
  if (!isChrome) return;
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    if (!tab.id) continue;
    try {
      await chrome.tabs.sendMessage(tab.id, { kind: 'disable' } satisfies Message);
    } catch {
      // ignore
    }
  }
}

async function handleMessage(msg: Message): Promise<unknown> {
  switch (msg.kind) {
    case 'apply': {
      await setSettings(msg.settings);
      await broadcastApply(msg.settings);
      return { ok: true };
    }
    case 'disable': {
      const current = await getSettings();
      await setSettings({ ...current, mode: 'off' });
      await broadcastDisable();
      return { ok: true };
    }
    case 'get-status': {
      const settings = await getSettings();
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const host = tabs[0]?.url ? new URL(tabs[0].url).hostname : '';
      const effective = host ? await resolveEffectiveSettings(host) : settings;
      return { kind: 'status', settings, mode: effective.mode, host } satisfies Message;
    }
    case 'open-inspector': {
      const win = await chrome.windows.getCurrent();
      if (win.id && chrome.sidePanel) {
        await chrome.sidePanel.open({ windowId: win.id });
      }
      return { ok: true };
    }
    case 'set-site': {
      await setSiteProfile(msg.host, (msg as { profile: SiteProfile | null }).profile ?? null);
      const effective = await resolveEffectiveSettings(msg.host);
      await broadcastApply(effective);
      return { ok: true };
    }
    case 'list-sites': {
      const sites = await getAllSites();
      return { kind: 'list-sites-result', sites } satisfies Message;
    }
  }
  return { ok: false };
}

if (isChrome) {
  chrome.runtime.onMessage.addListener((msg: Message, _sender, sendResponse) => {
    handleMessage(msg)
      .then((res) => sendResponse(res))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  });

  chrome.runtime.onInstalled.addListener(async () => {
    if (chrome.sidePanel) {
      await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });
    }
  });

  chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
    if (changeInfo.status !== 'complete') return;
    try {
      const tab = await chrome.tabs.get(tabId);
      if (!tab.url) return;
      const host = new URL(tab.url).hostname;
      const effective = await resolveEffectiveSettings(host);
      await chrome.tabs.sendMessage(tabId, { kind: 'apply', settings: effective } satisfies Message);
    } catch {
      // tab may not have content script
    }
  });
}

export { handleMessage, exportStore };
