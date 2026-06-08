import { useEffect, useRef, useState } from 'react';
import { getSettings, resolveEffectiveSettings, setSettings, setSiteProfile, getAllSites, type SetResult } from '../core/storage';
import { ALL_MODES, type Mode, type Settings, type SiteProfile } from '../core/types';
import { modeLabel } from '../core/contrast';
import type { DetectionResult, Message } from '../shared/messages';
import ModeSelector from './components/ModeSelector';
import StrengthSlider from './components/StrengthSlider';
import ToggleGroup from './components/ToggleGroup';
import SiteExceptionList from './components/SiteExceptionList';

const isChrome = typeof chrome !== 'undefined' && !!chrome.runtime;
const DEBOUNCE_MS = 400;

async function sendMessage<T>(msg: Message): Promise<T> {
  return new Promise((resolve) => {
    if (!isChrome) return resolve(undefined as T);
    chrome.runtime.sendMessage(msg, (res) => resolve(res as T));
  });
}

function isQuotaError(r: SetResult): r is { ok: false; reason: 'quota'; message: string } {
  return !r.ok && r.reason === 'quota';
}

export default function App() {
  const [settings, setLocal] = useState<Settings | null>(null);
  const [host, setHost] = useState<string>('');
  const [sites, setSites] = useState<Record<string, SiteProfile>>({});
  const [detection, setDetection] = useState<DetectionResult | null>(null);
  const [activeMode, setActiveMode] = useState<Mode>('off');
  const [quotaWarning, setQuotaWarning] = useState<string | null>(null);

  const debounceTimerRef = useRef<number | null>(null);
  const pendingSettingsRef = useRef<Settings | null>(null);

  function clearDebounce() {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }

  async function flushPending() {
    if (pendingSettingsRef.current) {
      const pending = pendingSettingsRef.current;
      pendingSettingsRef.current = null;
      clearDebounce();
      const result = await setSettings(pending);
      if (isQuotaError(result)) {
        setQuotaWarning('Storage quota reached — settings may not sync across devices. Try again in a minute.');
      } else if (result.ok) {
        setQuotaWarning(null);
      }
    }
  }

  useEffect(() => {
    void (async () => {
      const s = await getSettings();
      setLocal(s);
      const [tab] = (isChrome ? await chrome.tabs.query({ active: true, currentWindow: true }) : []) as chrome.tabs.Tab[];
      const h = tab?.url ? new URL(tab.url).hostname : '';
      setHost(h);
      if (h) {
        const eff = await resolveEffectiveSettings(h);
        setActiveMode(eff.mode);
      } else {
        setActiveMode(s.mode);
      }
      setSites(await getAllSites());
    })();
    if (!isChrome) return;
    const listener = (msg: Message) => {
      if (msg.kind === 'detection-result') setDetection(msg.result);
    };
    chrome.runtime.onMessage.addListener(listener);
    return () => {
      chrome.runtime.onMessage.removeListener(listener);
      void flushPending();
    };
  }, []);

  function mergeSettings(base: Settings, patch: Partial<Settings>): Settings {
    return {
      ...base,
      ...patch,
      monochromacy: { ...base.monochromacy, ...(patch.monochromacy ?? {}) },
    };
  }

  async function updateImmediate(patch: Partial<Settings>) {
    if (!settings) return;
    const next = mergeSettings(settings, patch);
    setLocal(next);
    setQuotaWarning(null);
    const result = await setSettings(next);
    if (isQuotaError(result)) {
      setQuotaWarning('Storage quota reached — settings may not sync across devices. Try again in a minute.');
    }
    await sendMessage({ kind: 'apply', settings: next });
  }

  function updateDebounced(patch: Partial<Settings>) {
    if (!settings) return;
    const next = mergeSettings(settings, patch);
    setLocal(next);
    setQuotaWarning(null);
    void sendMessage({ kind: 'apply', settings: next });
    pendingSettingsRef.current = next;
    clearDebounce();
    debounceTimerRef.current = window.setTimeout(() => {
      void flushPending();
    }, DEBOUNCE_MS);
  }

  async function setMode(mode: Mode) {
    setActiveMode(mode);
    await updateImmediate({ mode });
  }

  function setStrength(strength: number) {
    updateDebounced({ strength });
  }

  async function toggleSite(siteHost: string) {
    const existing = sites[siteHost];
    if (existing) {
      const result = await setSiteProfile(siteHost, null);
      if (isQuotaError(result)) {
        setQuotaWarning('Storage quota reached — site override could not be removed. Try again in a minute.');
        return;
      }
    } else if (settings) {
      const result = await setSiteProfile(siteHost, {
        enabled: true,
        overrides: structuredClone(settings),
      });
      if (isQuotaError(result)) {
        setQuotaWarning('Storage quota reached — site override could not be saved. Try again in a minute.');
        return;
      }
    }
    const fresh = await getAllSites();
    setSites(fresh);
    if (settings) {
      await sendMessage({ kind: 'apply', settings });
    }
  }

  async function openInspector() {
    await sendMessage({ kind: 'open-inspector' });
    if (isChrome) {
      const win = await chrome.windows.getCurrent();
      if (win.id && chrome.sidePanel) await chrome.sidePanel.open({ windowId: win.id });
    }
  }

  if (!settings) {
    return <div className="subtitle">Loading…</div>;
  }

  return (
    <div>
      <h1>
        <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: 'linear-gradient(135deg, #ff6b6b, #ffc857, #5ad19a, #6aa9ff)' }} />
        SpectrumView
      </h1>
      <p className="subtitle">Color Vision Accessibility</p>

      {quotaWarning && (
        <div className="detection" style={{ background: 'rgba(255, 107, 107, 0.1)', borderColor: 'rgba(255, 107, 107, 0.4)', color: 'var(--sv-danger)' }}>
          <strong>Storage warning</strong>
          <div>{quotaWarning}</div>
        </div>
      )}

      {detection && detection.concerns.length > 0 && (
        <div className="detection">
          <strong>This page may be hard to read.</strong>
          {detection.concerns.slice(0, 2).map((c) => (
            <div key={c.selector}>{c.description}</div>
          ))}
        </div>
      )}

      <div className="section">
        <h2>Mode</h2>
        <ModeSelector modes={ALL_MODES} active={activeMode} onChange={setMode} />
      </div>

      <div className="section">
        <h2>Strength</h2>
        <StrengthSlider value={settings.strength} onChange={setStrength} disabled={activeMode === 'off'} />
      </div>

      <div className="section">
        <h2>Options</h2>
        <ToggleGroup
          options={[
            { key: 'preserveBranding', label: 'Preserve branding' },
            { key: 'improveContrast', label: 'Improve contrast' },
            { key: 'applyToImages', label: 'Apply to images' },
          ]}
          values={settings}
          onChange={(k, v) => void updateImmediate({ [k]: v } as Partial<Settings>)}
        />
        {activeMode === 'monochromacy' && (
          <ToggleGroup
            options={[
              { key: 'grayscale', label: 'Grayscale' },
              { key: 'patterns', label: 'Pattern enhancement' },
              { key: 'extremeContrast', label: 'Extreme contrast' },
            ]}
            values={settings.monochromacy}
            onChange={(k, v) => void updateImmediate({ monochromacy: { ...settings.monochromacy, [k]: v } })}
            nested
          />
        )}
      </div>

      <div className="section">
        <h2>Site Overrides{host ? ` (${host})` : ''}</h2>
        {host && (
          <button className="secondary" style={{ width: '100%', marginBottom: 8 }} onClick={() => void toggleSite(host)}>
            {sites[host] ? `Remove override for ${host}` : `Add override for ${host}`}
          </button>
        )}
        <SiteExceptionList sites={sites} onRemove={(h) => void toggleSite(h)} />
      </div>

      <div className="action-row">
        <button
          className={`primary ${activeMode !== 'off' ? 'danger' : ''}`}
          onClick={() => void setMode(activeMode === 'off' ? 'deuteranopia' : 'off')}
        >
          {activeMode === 'off' ? 'Enable' : 'Disable'}
        </button>
        <button className="secondary" onClick={() => void openInspector()}>Inspector</button>
      </div>

      <p className="subtitle" style={{ marginTop: 14, textAlign: 'center' }}>
        {activeMode !== 'off' && `Active: ${modeLabel(activeMode)}`}
        {activeMode === 'off' && 'No filter active'}
      </p>
    </div>
  );
}
