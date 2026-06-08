import { effectiveMatrix, toFeColorMatrix } from './matrices';
import type { Mode, Settings } from './types';

export const SVG_HOST_ID = 'sv-host';
export const SVG_HOST_STYLE_ID = 'sv-style';
export const SVG_FILTER_ID = 'sv-cvd';

export function buildSvgFilterMarkup(mode: Mode, strength: number): string {
  const m = effectiveMatrix(mode, strength);
  if (!m) return '';
  return `<svg xmlns="http://www.w3.org/2000/svg" id="${SVG_HOST_ID}" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"><defs><filter id="${SVG_FILTER_ID}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${toFeColorMatrix(m)}"/></filter></defs></svg>`;
}

export function rootFilterValue(mode: Mode, mono: Settings['monochromacy']): string {
  if (mode === 'off') return 'none';
  if (mode === 'monochromacy') {
    const parts: string[] = [];
    if (mono.grayscale) parts.push('grayscale(1)');
    if (mono.extremeContrast) parts.push('contrast(1.4) brightness(1.05)');
    else parts.push('contrast(1.1)');
    return parts.join(' ');
  }
  return `url(#${SVG_FILTER_ID})`;
}

export function buildMonochromacyStyle(settings: Settings): string {
  if (settings.mode !== 'monochromacy') return '';
  const m = settings.monochromacy;
  const rules: string[] = [];
  if (m.patterns) {
    rules.push(`[data-sv-status="error"], [role="alert"], .error, .alert-danger, .text-danger {
      background-image: repeating-linear-gradient(45deg, rgba(0,0,0,0.06) 0 4px, transparent 4px 8px) !important;
      border: 2px solid currentColor !important;
      padding: 4px 6px !important;
    }`);
    rules.push(`[data-sv-status="success"], .success, .text-success, .alert-success {
      background-image: repeating-linear-gradient(0deg, rgba(0,0,0,0.06) 0 4px, transparent 4px 8px) !important;
      border: 2px solid currentColor !important;
      padding: 4px 6px !important;
    }`);
    rules.push(`[data-sv-status="warning"], .warning, .text-warning, .alert-warning {
      background-image: repeating-linear-gradient(135deg, rgba(0,0,0,0.06) 0 4px, transparent 4px 8px) !important;
      border: 2px solid currentColor !important;
      padding: 4px 6px !important;
    }`);
  }
  if (m.extremeContrast) {
    rules.push(`* { text-shadow: 0 0 1px currentColor !important; }`);
  }
  rules.push(`a, a * { text-decoration: underline !important; text-underline-offset: 2px !important; }`);
  rules.push(`button, [role="button"], input[type="submit"], input[type="button"] {
    border: 2px solid currentColor !important;
    box-shadow: 0 0 0 1px Canvas !important;
  }`);
  return rules.join('\n');
}
