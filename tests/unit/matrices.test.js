import { describe, expect, it } from 'vitest';
import { blendMatrices, correctionMatrixFor, effectiveMatrix, simulationMatrix, toFeColorMatrix } from '../../src/core/matrices';
describe('matrices', () => {
    it('returns null for off mode', () => {
        expect(effectiveMatrix('off', 100)).toBeNull();
    });
    it('returns luma matrix for monochromacy', () => {
        const m = effectiveMatrix('monochromacy', 100);
        expect(m).not.toBeNull();
        expect(m[0][0]).toBeCloseTo(0.2126, 4);
        expect(m[1][1]).toBeCloseTo(0.7152, 4);
        expect(m[2][2]).toBeCloseTo(0.0722, 4);
    });
    it('strength=0 returns identity blend', () => {
        const m = effectiveMatrix('deuteranopia', 0);
        expect(m).not.toBeNull();
        expect(m[0][0]).toBeCloseTo(1, 4);
        expect(m[0][1]).toBeCloseTo(0, 4);
    });
    it('strength=100 returns full correction', () => {
        const m = effectiveMatrix('protanopia', 100);
        const corr = correctionMatrixFor('protanopia');
        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 5; c++) {
                expect(m[r][c]).toBeCloseTo(corr[r][c], 3);
            }
        }
    });
    it('correction is not the same as simulation for any mode', () => {
        for (const mode of ['deuteranopia', 'protanopia', 'tritanopia']) {
            expect(correctionMatrixFor(mode)).not.toEqual(simulationMatrix(mode));
        }
    });
    it('alpha row is preserved (0,0,0,1,0)', () => {
        for (const mode of ['deuteranopia', 'protanopia', 'tritanopia']) {
            const m = correctionMatrixFor(mode);
            expect(m[3]).toEqual([0, 0, 0, 1, 0]);
        }
    });
    it('blend is a linear interpolation', () => {
        const id = [
            [1, 0, 0, 0, 0],
            [0, 1, 0, 0, 0],
            [0, 0, 1, 0, 0],
            [0, 0, 0, 1, 0],
        ];
        const corr = correctionMatrixFor('deuteranopia');
        const blended = blendMatrices(id, corr, 0.5);
        expect(blended[0][0]).toBeCloseTo((1 + corr[0][0]) / 2, 4);
    });
    it('toFeColorMatrix produces a 20-value space-separated string', () => {
        const m = effectiveMatrix('deuteranopia', 100);
        const s = toFeColorMatrix(m);
        const parts = s.split(' ');
        expect(parts.length).toBe(20);
    });
});
