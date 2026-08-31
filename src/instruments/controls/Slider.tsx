interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Logarithmic slider (min must be > 0). */
  log?: boolean;
  format: (v: number) => string;
  onChange: (v: number) => void;
}

export function Slider({ label, value, min, max, step, log, format, onChange }: SliderProps) {
  const toSlider = (v: number) => (log ? Math.log10(v) : v);
  const fromSlider = (s: number) => (log ? 10 ** s : s);
  return (
    <div className="ctl">
      <label>{label}</label>
      <div className="value">{format(value)}</div>
      <input
        type="range"
        min={toSlider(min)}
        max={toSlider(max)}
        step={log ? 0.01 : (step ?? (max - min) / 100)}
        value={toSlider(value)}
        onChange={(e) => onChange(fromSlider(Number(e.target.value)))}
      />
    </div>
  );
}
