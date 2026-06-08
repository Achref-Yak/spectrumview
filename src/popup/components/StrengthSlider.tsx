interface Props {
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
}

export default function StrengthSlider({ value, onChange, disabled }: Props) {
  return (
    <div className="slider-row">
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label="Correction strength"
      />
      <span className="value">{value}%</span>
    </div>
  );
}
