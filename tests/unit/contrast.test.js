import { describe, expect, it } from 'vitest';
import { contrastRatio, deltaE, parseColor, relativeLuminance, wcagLevel } from '../../src/core/contrast';
describe('contrast', () => {
    it('computes luminance correctly', () => {
        expect(relativeLuminance(255, 255, 255)).toBeCloseTo(1, 3);
        expect(relativeLuminance(0, 0, 0)).toBeCloseTo(0, 3);
        expect(relativeLuminance(255, 0, 0)).toBeCloseTo(0.2126, 3);
    });
    it('contrast ratio of black/white is 21:1', () => {
        const r = contrastRatio([0, 0, 0], [255, 255, 255]);
        expect(r).toBeCloseTo(21, 0);
    });
    it('contrast ratio of identical colors is 1:1', () => {
        expect(contrastRatio([128, 128, 128], [128, 128, 128])).toBeCloseTo(1, 3);
    });
    it('WCAG levels: 4.5 = AA, 7 = AAA, below = fail', () => {
        expect(wcagLevel(7)).toBe('AAA');
        expect(wcagLevel(4.5)).toBe('AA');
        expect(wcagLevel(3)).toBe('fail');
        expect(wcagLevel(3, true)).toBe('AA');
        expect(wcagLevel(4.5, true)).toBe('AAA');
    });
    it('parses hex colors', () => {
        expect(parseColor('#fff')).toEqual([255, 255, 255, 1]);
        expect(parseColor('#000000')).toEqual([0, 0, 0, 1]);
        expect(parseColor('#ff0000')).toEqual([255, 0, 0, 1]);
    });
    it('parses rgb()/rgba()', () => {
        expect(parseColor('rgb(10, 20, 30)')).toEqual([10, 20, 30, 1]);
        expect(parseColor('rgba(10, 20, 30, 0.5)')).toEqual([10, 20, 30, 0.5]);
    });
    it('returns null for invalid input', () => {
        expect(parseColor('not-a-color')).toBeNull();
        expect(parseColor('#xyz')).toBeNull();
    });
    it('deltaE of identical colors is 0', () => {
        expect(deltaE([100, 100, 100], [100, 100, 100])).toBeCloseTo(0, 3);
    });
    it('deltaE of very different colors is large', () => {
        const d = deltaE([0, 0, 0], [255, 255, 255]);
        expect(d).toBeGreaterThan(80);
    });
});
