import { resolveEffectiveSettings } from '../core/storage';
import { buildSvgFilterMarkup, rootFilterValue, SVG_HOST_ID, SVG_HOST_STYLE_ID } from '../core/svg-filter';
import type { Settings } from '../core/types';
import type { Message } from '../shared/messages';
import { setupMutationObserver } from './mutation-observer';
import { runMonochromacyPass, removeMonochromacyPass } from './monochromacy';
import { runDetection, sampleForInspector } from './detection';
import { annotateStatusIndicators } from './status-annotations';

let currentSettings: Settings | null = null;
let observerTimer: number | null = null;
let detectorTimer: number | null = null;

function debounce(fn: () => void, ms: number): () => void {
  return () => {
    if (observerTimer !== null) window.clearTimeout(observerTimer);
    observerTimer = window.setTimeout(fn, ms);
  };
}

function applyToDocument(settings: Settings): void {
  currentSettings = settings;
  const root = document.documentElement;
  if (settings.mode === 'off') {
    removeFilter();
    removeMonochromacyPass();
    return;
  }
  injectFilterHost(settings);
  root.style.filter = rootFilterValue(settings.mode, settings.monochromacy);
  if (!settings.applyToImages) {
    injectImageExclusion();
  } else {
    removeImageExclusion();
  }
  if (settings.mode === 'monochromacy') {
    runMonochromacyPass(settings);
    annotateStatusIndicators();
  } else {
    removeMonochromacyPass();
  }
  scheduleDetection();
}

function injectFilterHost(settings: Settings): void {
  const markup = buildSvgFilterMarkup(settings.mode, settings.strength);
  if (!markup) return;
  let host = document.getElementById(SVG_HOST_ID);
  if (!host) {
    host = document.createElement('div');
    host.id = SVG_HOST_ID;
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;';
    document.documentElement.appendChild(host);
  }
  host.innerHTML = markup;
  const style = document.getElementById(SVG_HOST_STYLE_ID) ?? document.createElement('style');
  style.id = SVG_HOST_STYLE_ID;
  style.textContent = `#${SVG_HOST_ID}, #${SVG_HOST_ID} * { filter: none !important; }`;
  if (!style.parentNode) document.documentElement.appendChild(style);
}

function removeFilter(): void {
  document.documentElement.style.filter = '';
  document.getElementById(SVG_HOST_ID)?.remove();
  document.getElementById(SVG_HOST_STYLE_ID)?.remove();
  removeImageExclusion();
}

function injectImageExclusion(): void {
  const id = 'sv-img-exclude';
  let s = document.getElementById(id);
  if (!s) {
    s = document.createElement('style');
    s.id = id;
    document.documentElement.appendChild(s);
  }
  s.textContent = `img, picture, video, canvas, [style*="background-image"] { filter: none !important; }`;
}

function removeImageExclusion(): void {
  document.getElementById('sv-img-exclude')?.remove();
}

function scheduleDetection(): void {
  if (detectorTimer !== null) window.clearTimeout(detectorTimer);
  detectorTimer = window.setTimeout(async () => {
    if (!currentSettings || currentSettings.mode === 'off') return;
    const result = runDetection(currentSettings);
    chrome.runtime.sendMessage({ kind: 'detection-result', result } satisfies Message);
  }, 1500);
}

async function init(): Promise<void> {
  const host = location.hostname;
  const settings = await resolveEffectiveSettings(host);
  applyToDocument(settings);
  const debounced = debounce(async () => {
    const fresh = await resolveEffectiveSettings(location.hostname);
    if (JSON.stringify(fresh) !== JSON.stringify(currentSettings)) {
      applyToDocument(fresh);
    }
  }, 250);
  setupMutationObserver(debounced);
  chrome.runtime.onMessage.addListener((msg: Message, _sender, sendResponse) => {
    if (msg.kind === 'apply') {
      applyToDocument(msg.settings);
      sendResponse({ ok: true });
    } else if (msg.kind === 'inspector-request') {
      const pairs = sampleForInspector();
      sendResponse({ kind: 'inspector-sample', pairs } satisfies Message);
    } else if (msg.kind === 'get-status') {
      sendResponse({
        kind: 'status',
        settings: currentSettings ?? settings,
        mode: currentSettings?.mode ?? 'off',
        host,
      } satisfies Message);
    }
    return true;
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => void init(), { once: true });
} else {
  void init();
}
