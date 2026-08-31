// Seven-segment display rendering a string like "12.34", "-0.5", "OL".
// Characters supported: 0-9 - space O L (decimal points attach to the
// preceding digit).

const SEGS: Record<string, string> = {
  //         abcdefg
  '0': '1111110',
  '1': '0110000',
  '2': '1101101',
  '3': '1111001',
  '4': '0110011',
  '5': '1011011',
  '6': '1011111',
  '7': '1110000',
  '8': '1111111',
  '9': '1111011',
  '-': '0000001',
  ' ': '0000000',
  O: '1111110',
  L: '0001110',
};

// Segment geometry within a 22×38 digit cell.
const SEG_SHAPES = [
  'M4,2 L18,2 L15,5 L7,5 Z', // a top
  'M19,3 L19,17 L16,14 L16,6 Z', // b top-right
  'M19,21 L19,35 L16,32 L16,24 Z', // c bottom-right
  'M4,36 L18,36 L15,33 L7,33 Z', // d bottom
  'M3,21 L3,35 L6,32 L6,24 Z', // e bottom-left
  'M3,3 L3,17 L6,14 L6,6 Z', // f top-left
  'M4,19 L7,17.5 L15,17.5 L18,19 L15,20.5 L7,20.5 Z', // g middle
];

interface SevenSegProps {
  text: string;
  color?: string;
  offColor?: string;
  height?: number;
}

export function SevenSeg({ text, color = '#ffd23f', offColor = 'rgba(255,210,63,0.08)', height = 34 }: SevenSegProps) {
  // Split into cells: each cell is a char plus optional trailing '.'
  const cells: { ch: string; dot: boolean }[] = [];
  for (const ch of text) {
    if (ch === '.' && cells.length > 0) cells[cells.length - 1].dot = true;
    else cells.push({ ch, dot: false });
  }
  const w = cells.length * 24 + 6;
  return (
    <svg
      viewBox={`0 0 ${w} 40`}
      height={height}
      style={{ background: '#131008', borderRadius: 4, padding: '2px 4px' }}
    >
      {cells.map((c, i) => {
        const pattern = SEGS[c.ch] ?? SEGS[' '];
        return (
          <g key={i} transform={`translate(${i * 24 + 3},1)`}>
            {SEG_SHAPES.map((d, s) => (
              <path key={s} d={d} fill={pattern[s] === '1' ? color : offColor} />
            ))}
            {c.dot && <circle cx={21.5} cy={35} r={1.8} fill={color} />}
          </g>
        );
      })}
    </svg>
  );
}
