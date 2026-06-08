interface ToggleOption<K extends string> {
  key: K;
  label: string;
}

interface Props<K extends string> {
  options: ToggleOption<K>[];
  values: Record<K, boolean>;
  onChange: (key: K, value: boolean) => void;
  nested?: boolean;
}

export default function ToggleGroup<K extends string>({ options, values, onChange, nested }: Props<K>) {
  return (
    <div style={nested ? { paddingLeft: 8, borderLeft: '2px solid var(--sv-border)', marginTop: 6 } : undefined}>
      {options.map((opt) => (
        <label key={opt.key} className="toggle">
          <input
            type="checkbox"
            checked={Boolean(values[opt.key])}
            onChange={(e) => onChange(opt.key, e.target.checked)}
          />
          <span>{opt.label}</span>
        </label>
      ))}
    </div>
  );
}
