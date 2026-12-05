import { useState } from 'react'
import s from './Charts.module.css'

/** Rounds the axis maximum up to a clean number (5, 10, 20, 50, 100…). */
function niceMax(v: number): number {
  if (v <= 5) return 5
  const p = 10 ** Math.floor(Math.log10(v))
  return [1, 2, 5, 10].map((m) => m * p).find((m) => m >= v) ?? v
}

interface ColumnProps {
  data: { label: string; value: number }[]
  formatLabel: (label: string) => string
  unit: string
  title: string
}

/**
 * Single-series column chart in plain SVG: one hue, hairline grid, 4px rounded tops,
 * a hover tooltip, and a hidden table for screen readers.
 */
export function ColumnChart({ data, formatLabel, unit, title }: ColumnProps) {
  const [active, setActive] = useState<number | null>(null)
  const W = 640, H = 200, left = 32, bottom = 22, top = 8
  const max = niceMax(Math.max(1, ...data.map((d) => d.value)))
  const band = (W - left) / Math.max(1, data.length)
  const bw = Math.min(24, band - 2)
  const y = (v: number) => top + (H - top - bottom) * (1 - v / max)
  const ticks = [0, max / 2, max]
  const every = Math.ceil(data.length / 8) // x labels: about 8, never crowded

  return (
    <div className={s.columns}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title}>
        {ticks.map((tk) => (
          <g key={tk}>
            <line className={s.grid} x1={left} x2={W} y1={y(tk)} y2={y(tk)} />
            <text className={s.axis} x={left - 6} y={y(tk) + 4} textAnchor="end">{tk}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = left + i * band + (band - bw) / 2
          const h = Math.max(0, y(0) - y(d.value))
          const r = Math.min(4, h)
          // rounded data-end, square at the baseline
          const path = h === 0 ? '' :
            `M${x},${y(0)} V${y(d.value) + r} Q${x},${y(d.value)} ${x + r},${y(d.value)} ` +
            `H${x + bw - r} Q${x + bw},${y(d.value)} ${x + bw},${y(d.value) + r} V${y(0)} Z`
          return (
            <g key={d.label}>
              <path d={path} className={`${s.col} ${active === i ? s.colActive : ''}`} />
              {i % every === 0 && (
                <text className={s.axis} x={x + bw / 2} y={H - 6} textAnchor="middle">{formatLabel(d.label)}</text>
              )}
              <rect className={s.hit} x={left + i * band} y={top} width={band} height={H - top - bottom}
                onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)} />
            </g>
          )
        })}
      </svg>
      {active != null && (
        <div className={s.tooltip} style={{ left: `${((left + (active + 0.5) * band) / W) * 100}%` }}>
          {formatLabel(data[active].label)} · <strong>{data[active].value}</strong> {unit}
        </div>
      )}
      <table className="visually-hidden">
        <caption>{title}</caption>
        <tbody>{data.map((d) => <tr key={d.label}><th>{formatLabel(d.label)}</th><td>{d.value}</td></tr>)}</tbody>
      </table>
    </div>
  )
}

interface BarItem { label: string; value: number; sub?: string }

/** Horizontal bars with the value at the tip — for rankings and the funnel. */
export function BarList({ items }: { items: BarItem[] }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <ul className={s.bars}>
      {items.map((it) => (
        <li key={it.label} className={s.bar}>
          <span className={s.barLabel} title={it.label}>{it.label}</span>
          <span className={s.barTrack}>
            <span className={s.barFill} style={{ width: `${(it.value / max) * 85}%` }} />
            <span className={s.barValue}>{it.value}{it.sub && <span className={s.barSub}>{it.sub}</span>}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

export function Stat({ label, value, note }: { label: string; value: number | string; note?: string }) {
  return (
    <div className={s.stat}>
      <span className={s.statLabel}>{label}</span>
      <span className={s.statValue}>{typeof value === 'number' ? value.toLocaleString() : value}</span>
      {note && <span className={s.statNote}>{note}</span>}
    </div>
  )
}
