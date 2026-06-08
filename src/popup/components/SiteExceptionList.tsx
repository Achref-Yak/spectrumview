import type { SiteProfile } from '../../core/types';

interface Props {
  sites: Record<string, SiteProfile>;
  onRemove: (host: string) => void;
}

export default function SiteExceptionList({ sites, onRemove }: Props) {
  const entries = Object.entries(sites);
  if (entries.length === 0) {
    return <p className="subtitle" style={{ margin: 0 }}>No site overrides yet.</p>;
  }
  return (
    <div>
      {entries.map(([host, profile]) => (
        <div key={host} className="host-row">
          <span className="host">
            {host}
            <span style={{ color: 'var(--sv-text-dim)', marginLeft: 6, fontSize: 11 }}>
              {profile.enabled === false ? '(disabled)' : profile.overrides ? '(custom)' : '(enabled)'}
            </span>
          </span>
          <button onClick={() => onRemove(host)}>Remove</button>
        </div>
      ))}
    </div>
  );
}
