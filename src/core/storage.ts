import { DEFAULT_SETTINGS, DEFAULT_STORE, type Settings, type SiteProfile, type Store } from './types';

const isChrome = typeof chrome !== 'undefined' && !!chrome.storage;

export type SetResult =
  | { ok: true }
  | { ok: false; reason: 'quota' | 'unknown'; message: string };

interface MemoryBackend {
  get: () => Promise<Store>;
  set: (next: Store) => Promise<SetResult>;
}

function memoryStore(): MemoryBackend {
  let data: Store = structuredClone(DEFAULT_STORE);
  return {
    get: async () => data,
    set: async (next: Store) => {
      data = next;
      return { ok: true };
    },
  };
}

const mem: MemoryBackend = isChrome ? { get: async () => DEFAULT_STORE, set: async () => ({ ok: true } as const) } : memoryStore();

async function getRaw(): Promise<Store> {
  if (isChrome && chrome.storage.sync) {
    const result = await chrome.storage.sync.get(['settings', 'sites']);
    return {
      settings: { ...DEFAULT_SETTINGS, ...(result.settings ?? {}) },
      sites: (result.sites ?? {}) as Record<string, SiteProfile>,
    };
  }
  return mem.get();
}

async function setRaw(next: Store): Promise<SetResult> {
  if (isChrome && chrome.storage.sync) {
    try {
      await chrome.storage.sync.set({ settings: next.settings, sites: next.sites });
      return { ok: true };
    } catch (e) {
      const message = String((e as Error)?.message ?? e);
      if (/MAX_WRITE_OPERATIONS_PER_MINUTE|quota/i.test(message)) {
        return { ok: false, reason: 'quota', message };
      }
      return { ok: false, reason: 'unknown', message };
    }
  }
  return mem.set(next);
}

export async function getSettings(): Promise<Settings> {
  return (await getRaw()).settings;
}

export async function setSettings(settings: Settings): Promise<SetResult> {
  const current = await getRaw();
  return setRaw({ ...current, settings });
}

export async function getSiteProfile(host: string): Promise<SiteProfile | undefined> {
  const current = await getRaw();
  return current.sites[host];
}

export async function setSiteProfile(host: string, profile: SiteProfile | null): Promise<SetResult> {
  const current = await getRaw();
  const sites = { ...current.sites };
  if (profile === null) delete sites[host];
  else sites[host] = profile;
  return setRaw({ ...current, sites });
}

export async function getAllSites(): Promise<Record<string, SiteProfile>> {
  return (await getRaw()).sites;
}

export async function resolveEffectiveSettings(host: string): Promise<Settings> {
  const current = await getRaw();
  const profile = current.sites[host];
  if (!profile) return current.settings;
  if (profile.overrides) {
    return {
      ...current.settings,
      ...profile.overrides,
      monochromacy: { ...current.settings.monochromacy, ...(profile.overrides.monochromacy ?? {}) },
    };
  }
  if (profile.enabled === false) {
    return { ...current.settings, mode: 'off' };
  }
  return current.settings;
}

export function exportStore(): Promise<Store> {
  return getRaw();
}
