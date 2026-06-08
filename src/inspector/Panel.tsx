import { useEffect, useState } from 'react';
import type { InspectorPair, Message } from '../shared/messages';
import { wcagLevel } from '../core/contrast';

const isChrome = typeof chrome !== 'undefined' && !!chrome.tabs;

export default function Panel() {
  const [pairs, setPairs] = useState<InspectorPair[] | null>(null);
  const [loading, setLoading] = useState(false);

  async function sample() {
    setLoading(true);
    if (!isChrome) {
      setPairs([]);
      setLoading(false);
      return;
    }
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) {
      setPairs([]);
      setLoading(false);
      return;
    }
    try {
      const res = await chrome.tabs.sendMessage<Message>(tab.id, { kind: 'inspector-request' });
      if (res && res.kind === 'inspector-sample') setPairs(res.pairs);
      else setPairs([]);
    } catch {
      setPairs([]);
    }
    setLoading(false);
  }

  useEffect(() => {
    void sample();
  }, []);

  const stats = {
    bad: pairs?.filter((p) => wcagLevel(p.ratio) === 'fail').length ?? 0,
    warn: pairs?.filter((p) => p.ratio >= 3 && p.ratio < 4.5).length ?? 0,
    good: pairs?.filter((p) => p.ratio >= 4.5).length ?? 0,
  };

  return (
    <div>
      <header>
        <h1>Accessibility Inspector</h1>
        <button className="refresh" onClick={() => void sample()} disabled={loading}>
          {loading ? 'Sampling…' : 'Resample'}
        </button>
      </header>

      {pairs && (
        <div className="summary">
          <div className="stat bad">
            <div className="num">{stats.bad}</div>
            <div className="lbl">Below AA</div>
          </div>
          <div className="stat warn">
            <div className="num">{stats.warn}</div>
            <div className="lbl">AA Large only</div>
          </div>
          <div className="stat good">
            <div className="num">{stats.good}</div>
            <div className="lbl">AA Pass</div>
          </div>
        </div>
      )}

      {pairs === null && <div className="empty">Sampling page…</div>}
      {pairs && pairs.length === 0 && <div className="empty">No sampleable elements found.</div>}
      {pairs && pairs.length > 0 && (
        <div className="list">
          {pairs.slice(0, 50).map((p, i) => {
            const level = wcagLevel(p.ratio);
            const rowClass = level === 'fail' ? 'bad' : level === 'AA' && p.ratio < 7 ? 'warn' : 'good';
            return (
              <div key={i} className={`row ${rowClass}`}>
                <div className="swatch-row">
                  <div className="swatch" style={{ background: p.original }} />
                  <div className="swatch-text">{p.original}</div>
                  <span className={`ratio ${rowClass}`}>{p.ratio.toFixed(2)}:1</span>
                </div>
                <div className="text-preview">{p.text}</div>
                <div className="selector">{p.selector}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
