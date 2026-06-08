import type { Mode } from '../../core/types';
import { modeLabel } from '../../core/contrast';

interface Props {
  modes: readonly Mode[];
  active: Mode;
  onChange: (m: Mode) => void;
}

const DESCRIPTIONS: Record<Mode, string> = {
  off: 'No correction',
  deuteranopia: 'Green deficiency',
  protanopia: 'Red deficiency',
  tritanopia: 'Blue deficiency',
  monochromacy: 'Full color blindness',
};

export default function ModeSelector({ modes, active, onChange }: Props) {
  return (
    <div className="mode-list">
      {modes.map((m) => (
        <button
          key={m}
          className={`mode-btn ${active === m ? 'active' : ''}`}
          onClick={() => onChange(m)}
          aria-pressed={active === m}
        >
          <span>{modeLabel(m)}</span>
          <span className="desc">{DESCRIPTIONS[m]}</span>
        </button>
      ))}
    </div>
  );
}
