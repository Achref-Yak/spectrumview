import { contrastRatio, deltaE, parseColor } from '../core/contrast';
import type { Settings } from '../core/types';
import { effectiveMatrix } from '../core/matrices';
import type { DetectionConcern, DetectionResult, InspectorPair } from '../shared/messages';
import { ALL_MODES } from '../core/types';

const MAX_SCAN = 500;

export function runDetection(settings: Settings): DetectionResult {
  const concerns: DetectionConcern[] = [];
  const host = location.hostname;
  scanLowContrast(concerns);
  scanChartHeuristics(concerns);
  void settings;
  return { host, concerns };
}

function scanLowContrast(concerns: DetectionConcern[]): void {
  const textNodes: HTMLElement[] = [];
  const all = document.body?.querySelectorAll<HTMLElement>('h1, h2, h3, p, a, button, span, li, td, label') ?? [];
  for (let i = 0; i < Math.min(all.length, MAX_SCAN); i++) {
    const el = all[i];
    if (!el.offsetParent && el.tagName !== 'BODY') continue;
    const text = (el.textContent ?? '').trim();
    if (text.length < 2) continue;
    const cs = getComputedStyle(el);
    const fg = parseColor(cs.color);
    let bgEl: HTMLElement | null = el;
    let bg = parseColor(getComputedStyle(bgEl).backgroundColor);
    while (bgEl && (!bg || bg[3] === 0)) {
      bgEl = bgEl.parentElement;
      if (!bgEl) break;
      bg = parseColor(getComputedStyle(bgEl).backgroundColor);
    }
    if (!fg || !bg) continue;
    const ratio = contrastRatio([fg[0], fg[1], fg[2]], [bg[0], bg[1], bg[2]]);
    if (ratio < 4.5) {
      textNodes.push(el);
    }
  }
  if (textNodes.length > 0) {
    concerns.push({
      type: 'low-contrast',
      selector: textNodes[0].tagName.toLowerCase() + (textNodes[0].id ? `#${textNodes[0].id}` : ''),
      description: `${textNodes.length} text element(s) below WCAG AA contrast ratio.`,
      affectedModes: [...ALL_MODES],
    });
  }
}

function scanChartHeuristics(concerns: DetectionConcern[]): void {
  const svgs = document.body?.querySelectorAll('svg') ?? [];
  for (let i = 0; i < Math.min(svgs.length, 20); i++) {
    const svg = svgs[i];
    const rects = svg.querySelectorAll('rect, path, circle, line, polyline');
    if (rects.length < 5) continue;
    const fills = new Set<string>();
    for (let j = 0; j < Math.min(rects.length, 200); j++) {
      const fill = rects[j].getAttribute('fill') ?? getComputedStyle(rects[j] as Element).fill;
      if (fill && fill !== 'none' && fill !== 'transparent') fills.add(fill);
    }
    if (fills.size >= 5) {
      concerns.push({
        type: 'chart-detected',
        selector: svg.tagName.toLowerCase() + (svg.id ? `#${svg.id}` : ''),
        description: `Chart-like SVG with ${fills.size} distinct fill colors detected.`,
        affectedModes: ['deuteranopia', 'protanopia', 'tritanopia'],
      });
      break;
    }
  }
}

function applyMatrixToRgb(r: number, g: number, b: number, m: ReturnType<typeof effectiveMatrix>): [number, number, number] {
  if (!m) return [r, g, b];
  const nr = m[0][0] * r + m[0][1] * g + m[0][2] * b + m[0][4];
  const ng = m[1][0] * r + m[1][1] * g + m[1][2] * b + m[1][4];
  const nb = m[2][0] * r + m[2][1] * g + m[2][2] * b + m[2][4];
  return [
    Math.max(0, Math.min(255, Math.round(nr))),
    Math.max(0, Math.min(255, Math.round(ng))),
    Math.max(0, Math.min(255, Math.round(nb))),
  ];
}

export function sampleForInspector(): InspectorPair[] {
  const out: InspectorPair[] = [];
  const all = document.body?.querySelectorAll<HTMLElement>('button, a, h1, h2, h3, p, span, .alert, .badge, [role="alert"]') ?? [];
  for (let i = 0; i < Math.min(all.length, 200); i++) {
    const el = all[i];
    const text = (el.textContent ?? '').trim().slice(0, 80);
    if (!text) continue;
    const cs = getComputedStyle(el);
    const fg = parseColor(cs.color);
    if (!fg) continue;
    const bgEl = el.closest<HTMLElement>('[style*="background"], .card, body, html') ?? el.parentElement;
    const bg = parseColor(bgEl ? getComputedStyle(bgEl).backgroundColor : 'rgb(255,255,255)');
    if (!bg) continue;
    const ratio = contrastRatio([fg[0], fg[1], fg[2]], [bg[0], bg[1], bg[2]]);
    let selector = el.tagName.toLowerCase();
    if (el.id) selector += `#${el.id}`;
    if (el.className && typeof el.className === 'string') {
      const cls = el.className.trim().split(/\s+/).slice(0, 2).join('.');
      if (cls) selector += `.${cls}`;
    }
    out.push({
      selector,
      text,
      original: cs.color,
      accessible: cs.color,
      ratio: Math.round(ratio * 100) / 100,
      elementId: el.id || undefined,
    });
  }
  return out;
}

void deltaE;
void applyMatrixToRgb;
