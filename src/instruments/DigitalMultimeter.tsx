import { useEffect, useState } from 'react';
import { SevenSeg } from './controls/SevenSeg';

interface DigitalMultimeterProps {
  value: number | 'OL';
  unit: string;
  label?: string;
  /** Simulated last-digit flicker (display noise only, not model noise). */
  jitterCounts?: number;
}

function formatReading(v: number): string {
  const a = Math.abs(v);
  let s: string;
  if (a >= 1000) s = v.toFixed(1);
  else if (a >= 100) s = v.toFixed(2);
  else if (a >= 10) s = v.toFixed(3);
  else s = v.toFixed(4);
  // keep at most 6 cells so the display width stays stable
  return s.slice(0, v < 0 ? 7 : 6).padStart(6, ' ');
}

export function DigitalMultimeter({ value, unit, label = 'DIGITAL MULTIMETER', jitterCounts = 1 }: DigitalMultimeterProps) {
  const [jitter, setJitter] = useState(0);
  useEffect(() => {
    if (value === 'OL' || jitterCounts === 0) return;
    const id = setInterval(() => {
      setJitter(Math.round((Math.random() * 2 - 1) * jitterCounts));
    }, 300);
    return () => clearInterval(id);
  }, [value, jitterCounts]);

  let text: string;
  if (value === 'OL') text = '    OL';
  else {
    const a = Math.abs(value);
    const lsd = a >= 1000 ? 0.1 : a >= 100 ? 0.01 : a >= 10 ? 0.001 : 0.0001;
    text = formatReading(value + jitter * lsd);
  }

  return (
    <div
      style={{
        background: '#20242c',
        border: '1px solid #0c0e12',
        borderRadius: 10,
        padding: '10px 16px 12px',
        display: 'inline-flex',
        flexDirection: 'column',
        gap: 6,
        alignItems: 'center',
      }}
    >
      <div style={{ fontSize: 10, letterSpacing: '0.12em', color: 'var(--muted)' }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <SevenSeg text={text} height={40} />
        <span style={{ fontSize: 15, color: 'var(--accent-2)', minWidth: 26 }}>{unit}</span>
      </div>
      <div style={{ fontSize: 10, color: 'var(--muted)' }}>input impedance 10 MΩ</div>
    </div>
  );
}
