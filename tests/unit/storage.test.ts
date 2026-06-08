import { beforeEach, describe, expect, it, vi } from 'vitest';

function makeChromeStorageSync(opts: { failMessage?: string } = {}) {
  const setImpl = (_data: Record<string, unknown>) => {
    if (opts.failMessage) {
      throw new Error(opts.failMessage);
    }
    return Promise.resolve();
  };
  return {
    storage: {
      sync: {
        get: (_keys: string[]) => Promise.resolve({}),
        set: setImpl,
      },
    },
    runtime: { lastError: undefined as { message: string } | undefined },
  };
}

function installChromeMock(opts: { failMessage?: string }): void {
  try {
    Object.defineProperty(globalThis, 'chrome', {
      value: makeChromeStorageSync(opts),
      writable: true,
      configurable: true,
    });
  } catch {
    // ignore
  }
}

function clearChromeMock(): void {
  try {
    Object.defineProperty(globalThis, 'chrome', {
      value: undefined,
      writable: true,
      configurable: true,
    });
  } catch {
    // ignore
  }
}

async function loadStorageFresh() {
  vi.resetModules();
  return import('../../src/core/storage');
}

describe('storage (memory fallback)', () => {
  beforeEach(() => {
    clearChromeMock();
  });

  it('returns default settings initially', async () => {
    const { getSettings } = await loadStorageFresh();
    const s = await getSettings();
    expect(s.mode).toBe('off');
    expect(s.strength).toBe(80);
  });

  it('persists settings across reads', async () => {
    const { getSettings, setSettings } = await loadStorageFresh();
    await setSettings({ ...(await getSettings()), mode: 'deuteranopia', strength: 50 });
    const s = await getSettings();
    expect(s.mode).toBe('deuteranopia');
    expect(s.strength).toBe(50);
  });

  it('stores and retrieves site profiles', async () => {
    const { getAllSites, setSiteProfile } = await loadStorageFresh();
    await setSiteProfile('example.com', { enabled: false });
    const all = await getAllSites();
    expect(all['example.com']).toEqual({ enabled: false });
  });

  it('deletes site profile when set to null', async () => {
    const { getAllSites, setSiteProfile } = await loadStorageFresh();
    await setSiteProfile('example.com', { enabled: false });
    await setSiteProfile('example.com', null);
    const all = await getAllSites();
    expect(all['example.com']).toBeUndefined();
  });

  it('resolves effective settings: site-disabled overrides global', async () => {
    const { getSettings, resolveEffectiveSettings, setSettings, setSiteProfile } = await loadStorageFresh();
    await setSettings({ ...(await getSettings()), mode: 'deuteranopia' });
    await setSiteProfile('example.com', { enabled: false });
    const eff = await resolveEffectiveSettings('example.com');
    expect(eff.mode).toBe('off');
  });

  it('resolves effective settings: no profile returns global', async () => {
    const { getSettings, resolveEffectiveSettings, setSettings } = await loadStorageFresh();
    await setSettings({ ...(await getSettings()), mode: 'protanopia' });
    const eff = await resolveEffectiveSettings('other.com');
    expect(eff.mode).toBe('protanopia');
  });
});

describe('storage quota guard', () => {
  beforeEach(() => {
    clearChromeMock();
  });

  it('returns { ok: true } on a successful write', async () => {
    installChromeMock({});
    const { getSettings, setSettings } = await loadStorageFresh();
    const result = await setSettings({ ...(await getSettings()), strength: 60 });
    expect(result.ok).toBe(true);
  });

  it('returns { ok: false, reason: "quota" } when MAX_WRITE_OPERATIONS_PER_MINUTE is exceeded', async () => {
    installChromeMock({ failMessage: 'MAX_WRITE_OPERATIONS_PER_MINUTE quota exceeded' });
    const { getSettings, setSettings } = await loadStorageFresh();
    const result = await setSettings({ ...(await getSettings()), strength: 60 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('quota');
      expect(result.message).toMatch(/MAX_WRITE_OPERATIONS_PER_MINUTE/);
    }
  });

  it('returns { ok: false, reason: "unknown" } on a non-quota error', async () => {
    installChromeMock({ failMessage: 'Some other storage failure' });
    const { getSettings, setSettings } = await loadStorageFresh();
    const result = await setSettings({ ...(await getSettings()), strength: 60 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('unknown');
      expect(result.message).toBe('Some other storage failure');
    }
  });

  it('setSiteProfile also surfaces quota errors', async () => {
    installChromeMock({ failMessage: 'quota exceeded' });
    const { setSiteProfile } = await loadStorageFresh();
    const result = await setSiteProfile('example.com', { enabled: true });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('quota');
    }
  });
});
