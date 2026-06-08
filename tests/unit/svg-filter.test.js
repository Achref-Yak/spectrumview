import { describe, expect, it } from 'vitest';
import { buildMonochromacyStyle, buildSvgFilterMarkup, rootFilterValue } from '../../src/core/svg-filter';
import { DEFAULT_SETTINGS } from '../../src/core/types';
describe('svg-filter', () => {
    it('returns empty markup when mode is off', () => {
        expect(buildSvgFilterMarkup('off', 100)).toBe('');
        expect(rootFilterValue('off', DEFAULT_SETTINGS.monochromacy)).toBe('none');
    });
    it('builds an svg with feColorMatrix for active modes', () => {
        const m = buildSvgFilterMarkup('deuteranopia', 80);
        expect(m).toContain('<feColorMatrix');
        expect(m).toContain('id="sv-cvd"');
        expect(m).toContain('feColorMatrix type="matrix"');
    });
    it('uses grayscale filter for monochromacy', () => {
        const v = rootFilterValue('monochromacy', { ...DEFAULT_SETTINGS.monochromacy, grayscale: true, extremeContrast: true });
        expect(v).toContain('grayscale(1)');
        expect(v).toContain('contrast(1.4)');
    });
    it('omits grayscale when disabled in settings', () => {
        const v = rootFilterValue('monochromacy', { ...DEFAULT_SETTINGS.monochromacy, grayscale: false });
        expect(v).not.toContain('grayscale(1)');
    });
    it('monochromacy style block has patterns and link underlines', () => {
        const css = buildMonochromacyStyle({ ...DEFAULT_SETTINGS, mode: 'monochromacy' });
        expect(css).toContain('text-decoration: underline');
        expect(css).toContain('repeating-linear-gradient');
    });
    it('monochromacy style block is empty for non-mono modes', () => {
        const css = buildMonochromacyStyle({ ...DEFAULT_SETTINGS, mode: 'deuteranopia' });
        expect(css).toBe('');
    });
});
