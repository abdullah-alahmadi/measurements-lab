interface ToggleProps {
  label: string;
  on: boolean;
  onChange: (on: boolean) => void;
}

export function Toggle({ label, on, onChange }: ToggleProps) {
  return (
    <div className="ctl" style={{ minWidth: 0 }}>
      <label>&nbsp;</label>
      <button className={`toggle-btn${on ? ' on' : ''}`} onClick={() => onChange(!on)}>
        {label} {on ? '●' : '○'}
      </button>
    </div>
  );
}
