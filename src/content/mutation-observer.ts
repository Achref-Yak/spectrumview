export function setupMutationObserver(onChange: () => void): MutationObserver {
  const obs = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'childList') {
        onChange();
        return;
      }
    }
  });
  obs.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['style', 'class'],
  });
  return obs;
}
