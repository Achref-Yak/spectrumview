import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAllSites, getSettings, resolveEffectiveSettings, setSettings, setSiteProfile } from '../../src/core/storage';
beforeEach(() => {
    globalThis.chrome = undefined;
    vi.resetModules();
});
describe('storage (memory fallback)', () => {
    it('returns default settings initially', async () => {
        const s = await getSettings();
        expect(s.mode).toBe('off');
        expect(s.strength).toBe(80);
    });
    it('persists settings across reads', async () => {
        await setSettings({ ...(await getSettings()), mode: 'deuteranopia', strength: 50 });
        const s = await getSettings();
        expect(s.mode).toBe('deuteranopia');
        expect(s.strength).toBe(50);
    });
    it('stores and retrieves site profiles', async () => {
        await setSiteProfile('example.com', { enabled: false });
        const all = await getAllSites();
        expect(all['example.com']).toEqual({ enabled: false });
    });
    it('deletes site profile when set to null', async () => {
        await setSiteProfile('example.com', { enabled: false });
        await setSiteProfile('example.com', null);
        const all = await getAllSites();
        expect(all['example.com']).toBeUndefined();
    });
    it('resolves effective settings: site-disabled overrides global', async () => {
        await setSettings({ ...(await getSettings()), mode: 'deuteranopia' });
        await setSiteProfile('example.com', { enabled: false });
        const eff = await resolveEffectiveSettings('example.com');
        expect(eff.mode).toBe('off');
    });
    it('resolves effective settings: no profile returns global', async () => {
        await setSettings({ ...(await getSettings()), mode: 'protanopia' });
        const eff = await resolveEffectiveSettings('other.com');
        expect(eff.mode).toBe('protanopia');
    });
});
