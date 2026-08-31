interface SelectControlProps<T extends string | number> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}

export function SelectControl<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: SelectControlProps<T>) {
  return (
    <div className="ctl" style={{ minWidth: 120 }}>
      <label>{label}</label>
      <select
        value={String(value)}
        onChange={(e) => {
          const opt = options.find((o) => String(o.value) === e.target.value);
          if (opt) onChange(opt.value);
        }}
        style={{
          background: 'var(--panel)',
          color: 'var(--text)',
          border: '1px solid var(--edge)',
          borderRadius: 8,
          padding: '7px 10px',
          font: 'inherit',
          fontSize: 13,
        }}
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
