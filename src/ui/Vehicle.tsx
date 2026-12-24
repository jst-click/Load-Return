import type { VType } from '../data/catalogue';
const shade = (hex: string, k: number) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
const Wheel = ({ x, y, r }: any) => <g><circle cx={x} cy={y} r={r + 1.5} fill="#fff" opacity=".9" /><circle cx={x} cy={y} r={r} fill="#1C2436" /><circle cx={x} cy={y} r={r * .48} fill="#C9D1E0" /><circle cx={x} cy={y} r={r * .16} fill="#1C2436" /></g>;
/**
 * Side view of a goods vehicle. With `free` and `total` the body shows four blocks:
 * amber = free space, navy = already filled.
 */
export function Vehicle({ v, color = '#2E86AB', className, free, total = 4, onPick, whole }: { v: VType; color?: string; className?: string; free?: number; total?: number; onPick?: (n: number) => void; whole?: boolean }) {
  const cabW = v.cab === 'auto' ? 38 : v.cab === 'mini' ? 40 : 46, bh = v.cab === 'truck' ? 56 : v.cab === 'mini' ? 40 : 36, W = v.len + cabW + 14, H = 104, base = 84, r = v.cab === 'truck' ? 11.5 : 9.5;
  const bx = 6, by = base - 8 - bh, bw = v.len, cx = bx + bw + 4, dk = shade(color, .78), blocks = free !== undefined;
  const ch = v.cab === 'truck' ? 62 : 54, ct = base - ch;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} aria-hidden={!onPick} style={{ overflow: 'visible' }}>
      <ellipse cx={W / 2} cy={base + r + 3} rx={W / 2 - 4} ry="3.5" fill="#0A1F48" opacity=".13" />
      <rect x={bx + 4} y={base - 9} width={bw + cabW - 14} height="7" rx="2" fill="#39435A" />
      {/* cab */}
      {v.cab === 'auto' ? <g>
        <path d={`M${cx} ${ct + 4}h20q9 1 13 20l3 14v18h-36Z`} fill="#E9A820" /><path d={`M${cx} ${ct + 4}h20q5 1 8 9h-28Z`} fill="#2B7A3E" /><path d={`M${cx + 9} ${ct + 16}h11q6 1 9 15h-20Z`} fill="#D6EAF7" /></g>
        : <g><path d={v.cab === 'truck' ? `M${cx} ${ct + 5}q0-5 5-5h25q7 0 9 7l5 24v29q0 4-4 4h-40Z` : `M${cx} ${ct + 4}q0-4 4-4h12q7 0 10 6l7 15q5 1 5 7v22q0 4-4 4h-34Z`} fill={color} />
          <path d={v.cab === 'truck' ? `M${cx + 14} ${ct + 9}h15q4 0 5 4l4 17h-24Z` : `M${cx + 8} ${ct + 6}h8q5 0 7 4l6 12h-21Z`} fill="#D6EAF7" /><path d={`M${cx + 4} ${ct + 36}h9`} stroke={dk} strokeWidth="2.500" strokeLinecap="round" /><rect x={cx + cabW - 8} y={base - 20} width="6" height="6" rx="2" fill="#FFD66B" /><path d={`M${cx} ${base - 10}h${cabW - 3}v6h-${cabW - 3}Z`} fill={dk} /></g>}
      {/* body */}
      {blocks ? <>
        <rect x={bx - 2} y={by - 2} width={bw + 4} height={bh + 4} rx="4" fill="#0A1F48" />
        {[0, 1, 2, 3].map(i => {
          const on = whole ? (free ?? 0) > 0 : i < (free ?? 0), out = i >= total, w = (bw - 5) / 4, x = bx + 1 + i * (w + 1);
          return <g key={i} onClick={onPick ? () => onPick(i + 1) : undefined} style={{ cursor: onPick ? 'pointer' : undefined }}>
            <rect x={x} y={by + 1} width={w} height={bh - 2} rx="2.500" fill={on ? '#FFB31A' : out ? '#33466F' : '#5A6C95'} style={{ transition: 'fill .18s' }} />
            {!on && <g opacity=".55" fill="#fff"><rect x={x + w * .16} y={by + bh * .52} width={w * .3} height={bh * .36} rx="1" /><rect x={x + w * .52} y={by + bh * .52} width={w * .3} height={bh * .36} rx="1" /><rect x={x + w * .3} y={by + bh * .16} width={w * .34} height={bh * .32} rx="1" /></g>}
          </g>;
        })}</>
        : v.closed ? <g><rect x={bx} y={by} width={bw} height={bh} rx="3" fill={shade(color, 1.18)} />{Array.from({ length: Math.floor(bw / 9) }, (_, i) => <path key={i} d={`M${bx + 6 + i * 9} ${by + 5}v${bh - 10}`} stroke={dk} opacity=".35" strokeWidth="1.500" />)}</g>
          : <g><rect x={bx} y={by + bh * .3} width={bw} height={bh * .7} rx="2" fill="#C98B4B" />{[.3, .53, .76].map(k => <path key={k} d={`M${bx} ${by + bh * k}h${bw}`} stroke="#8F5E2C" strokeWidth="1.300" />)}{Array.from({ length: Math.round(bw / 24) + 1 }, (_, i, ) => <rect key={i} x={bx + (i * (bw - 3)) / Math.round(bw / 24)} y={by + bh * .22} width="3" height={bh * .78} fill={color} />)}<path d={`M${bx + 2} ${by + bh * .3}q${bw * .12}-${bh * .3} ${bw * .3}-${bh * .22}t${bw * .4} 0t${bw * .28} ${bh * .22}Z`} fill={dk} /></g>}
      <Wheel x={bx + 20} y={base} r={r} />{v.axles > 1 && <Wheel x={bx + 20 + r * 2 + 4} y={base} r={r} />}<Wheel x={cx + (v.cab === 'auto' ? 24 : cabW / 2 - 2)} y={base} r={r} />
    </svg>);
}
