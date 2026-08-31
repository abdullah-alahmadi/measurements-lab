interface DecadeBoxProps {
  label?: string;
  /** Dial multipliers, largest first, e.g. [100000, 10000, 1000, 100, 10]. */
  decades: number[];
  ohms: number;
  onChange: (ohms: number) => void;
  /** Value formatter (defaults to ohms). Dial captions via multLabel. */
  format?: (v: number) => string;
  multLabel?: (mult: number) => string;
}

function formatOhms(r: number): string {
  if (r >= 1e6) return `${(r / 1e6).toFixed(4).replace(/\.?0+$/, '')} MΩ`;
  if (r >= 1e3) return `${(r / 1e3).toFixed(4).replace(/\.?0+$/, '')} kΩ`;
  return `${Number(r.toFixed(2))} Ω`;
}

export function DecadeBox({
  label = 'DECADE RESISTANCE BOX',
  decades,
  ohms,
  onChange,
  format = formatOhms,
  multLabel = (m) => `×${m >= 1000 ? `${m / 1000}k` : m}`,
}: DecadeBoxProps) {
  const smallest = decades[decades.length - 1];
  const digitOf = (mult: number) => Math.floor(Math.round(ohms / smallest) / Math.round(mult / smallest)) % 10;

  const setDigit = (mult: number, digit: number) => {
    const d = Math.max(0, Math.min(9, digit));
    const current = digitOf(mult);
    const next = ohms + (d - current) * mult;
    // round to the smallest dial step to kill float dust
    onChange(Math.round(next / smallest) * smallest);
  };

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ fontSize: 10, letterSpacing: '0.12em', color: 'var(--muted)', marginBottom: 4 }}>
        {label}
      </div>
      <div className="decade-box">
        {decades.map((mult) => (
          <div className="decade-dial" key={mult}>
            <span className="mult">{multLabel(mult)}</span>
            <button onClick={() => setDigit(mult, digitOf(mult) + 1)}>▲</button>
            <div className="digit">{digitOf(mult)}</div>
            <button onClick={() => setDigit(mult, digitOf(mult) - 1)}>▼</button>
          </div>
        ))}
      </div>
      <div className="decade-total">{format(ohms)}</div>
    </div>
  );
}
