const STATUS_GLYPHS: Array<{ pattern: RegExp; glyph: string; status: 'error' | 'success' | 'warning' | 'info' }> = [
  { pattern: /\berror\b|\bdanger\b|\bfail(ed|ing)?\b|\bcritical\b/i, glyph: '\u25B2 ', status: 'error' },
  { pattern: /\bsuccess\b|\bok\b|\bpass(ed|ing)?\b|\bcomplete(d)?\b/i, glyph: '\u25CF ', status: 'success' },
  { pattern: /\bwarn(ing)?\b|\bcaution\b|\bpending\b/i, glyph: '\u25A0 ', status: 'warning' },
  { pattern: /\binfo\b|\bnote\b/i, glyph: '\u25C6 ', status: 'info' },
];

const SEEN = new WeakSet<Element>();

export function annotateStatusIndicators(root: ParentNode = document): void {
  const candidates = root.querySelectorAll<HTMLElement>(
    '[role="alert"], [role="status"], .error, .success, .warning, .danger, .text-danger, .text-success, .text-warning, .alert, .badge, .notification, [class*="status-"]',
  );
  for (const el of candidates) {
    if (SEEN.has(el)) continue;
    SEEN.add(el);
    const text = (el.getAttribute('aria-label') ?? el.textContent ?? '').slice(0, 200);
    const match = STATUS_GLYPHS.find((g) => g.pattern.test(text) || g.pattern.test(el.className));
    if (!match) continue;
    if (!el.dataset.svAnnotated) {
      const original = el.textContent ?? '';
      if (!original.startsWith(match.glyph)) {
        el.dataset.svOriginalText = original;
        el.textContent = match.glyph + original;
      }
      el.dataset.svAnnotated = '1';
    }
    el.setAttribute('data-sv-status', match.status);
  }
}
