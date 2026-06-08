import { buildMonochromacyStyle } from '../core/svg-filter';
import type { Settings } from '../core/types';

const MONO_STYLE_ID = 'sv-mono-style';

export function runMonochromacyPass(settings: Settings): void {
  const css = buildMonochromacyStyle(settings);
  if (!css) return;
  let style = document.getElementById(MONO_STYLE_ID);
  if (!style) {
    style = document.createElement('style');
    style.id = MONO_STYLE_ID;
    document.documentElement.appendChild(style);
  }
  style.textContent = css;
}

export function removeMonochromacyPass(): void {
  document.getElementById(MONO_STYLE_ID)?.remove();
}
