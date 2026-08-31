import type { FgSettings } from '../engine/math/waveforms';
import { SegmentedControl } from './controls/SegmentedControl';
import { Slider } from './controls/Slider';
import { SevenSeg } from './controls/SevenSeg';

interface FunctionGeneratorProps {
  label?: string;
  value: FgSettings;
  onChange: (s: FgSettings) => void;
  minFreq?: number;
  maxFreq?: number;
  maxAmp?: number;
  showOffset?: boolean;
  showDuty?: boolean;
  /** Restrict selectable waveforms (default all three). */
  waves?: FgSettings['wave'][];
}

const fmtHz = (f: number) =>
  f >= 1000 ? `${Number((f / 1000).toPrecision(4))} kHz` : `${Number(f.toPrecision(4))} Hz`;

export function FunctionGenerator({
  label = 'FUNCTION GENERATOR',
  value,
  onChange,
  minFreq = 10,
  maxFreq = 100e3,
  maxAmp = 10,
  showOffset = false,
  showDuty = false,
  waves = ['sine', 'square', 'triangle'],
}: FunctionGeneratorProps) {
  const set = (patch: Partial<FgSettings>) => onChange({ ...value, ...patch });
  const freqText =
    value.freq >= 1000
      ? `${(value.freq / 1000).toFixed(3).slice(0, 5)}`
      : `${value.freq.toFixed(1).padStart(5, ' ')}`;

  return (
    <div
      style={{
        background: 'var(--panel-2)',
        border: '1px solid var(--edge)',
        borderRadius: 10,
        padding: '10px 14px 14px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <span style={{ fontSize: 10, letterSpacing: '0.12em', color: 'var(--muted)' }}>{label}</span>
        <SevenSeg text={freqText} height={26} color="#7fe3ff" offColor="rgba(127,227,255,0.07)" />
        <span style={{ fontSize: 12, color: 'var(--accent)' }}>{value.freq >= 1000 ? 'kHz' : 'Hz'}</span>
      </div>
      <div className="control-row">
        <SegmentedControl
          label="Waveform"
          options={waves.map((w) => ({ value: w, label: w === 'sine' ? '∿ sine' : w === 'square' ? '⊓ square' : '△ triangle' }))}
          value={value.wave}
          onChange={(w) => set({ wave: w })}
        />
        <Slider
          label="Frequency"
          value={value.freq}
          min={minFreq}
          max={maxFreq}
          log
          format={fmtHz}
          onChange={(f) => set({ freq: Number(f.toPrecision(3)) })}
        />
        <Slider
          label="Amplitude (peak)"
          value={value.amp}
          min={0}
          max={maxAmp}
          step={maxAmp / 100}
          format={(v) => `${v.toFixed(2)} V`}
          onChange={(a) => set({ amp: a })}
        />
        {showOffset && (
          <Slider
            label="DC offset"
            value={value.offset}
            min={-maxAmp}
            max={maxAmp}
            step={maxAmp / 50}
            format={(v) => `${v.toFixed(2)} V`}
            onChange={(o) => set({ offset: o })}
          />
        )}
        {showDuty && value.wave === 'square' && (
          <Slider
            label="Duty cycle"
            value={value.duty}
            min={0.05}
            max={0.95}
            step={0.05}
            format={(v) => `${Math.round(v * 100)} %`}
            onChange={(d) => set({ duty: d })}
          />
        )}
      </div>
    </div>
  );
}
