import { useT } from '../lang'

export function Sparkline({ values, color }: { values: number[]; color: string }) {
  const w = 84
  const h = 26
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * (w - 2) + 1
      const y = h - 2 - ((v - min) / span) * (h - 4)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

interface TrendChartProps {
  values: number[]
  /** Reference lines drawn behind the series, e.g. the 140 mmHg cut-off. */
  thresholds: { value: number; label: string; color: string }[]
  color: string
  decimals?: number
  unitId: string
  /** Where the fitted trend lands, and how many weeks ahead. Omitted when no trend fired. */
  projection?: { value: number; weeks: number } | null
}

/**
 * Hand-rolled SVG so the chart carries no dependency and scales cleanly on a
 * projector. Shows the reading trail, the clinical cut-offs it crossed, and the
 * least-squares trend the engine actually used.
 */
export function TrendChart({
  values,
  thresholds,
  color,
  decimals = 0,
  unitId,
  projection = null,
}: TrendChartProps) {
  const { t } = useT()
  const W = 340
  const H = 138
  const padL = 30
  const padR = projection ? 34 : 10
  const padT = 12
  const padB = 20

  const all = [...values, ...thresholds.map((s) => s.value), ...(projection ? [projection.value] : [])]
  const lo = Math.min(...all)
  const hi = Math.max(...all)
  const pad = (hi - lo) * 0.18 || 1
  const min = lo - pad
  const max = hi + pad

  // The x domain leaves room for the projected weeks when there is a projection.
  const span = values.length - 1 + (projection ? projection.weeks : 0)
  const x = (i: number) => padL + (i / span) * (W - padL - padR)
  const y = (v: number) => padT + (1 - (v - min) / (max - min)) * (H - padT - padB)

  const line = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const area = `${padL},${y(min)} ${line} ${x(values.length - 1)},${y(min)}`

  // Least-squares fit over the last 6 readings — the same window the engine uses.
  const tail = values.slice(-6)
  const n = tail.length
  const meanX = (n - 1) / 2
  const meanY = tail.reduce((a, b) => a + b, 0) / n
  let num = 0
  let den = 0
  tail.forEach((v, i) => {
    num += (i - meanX) * (v - meanY)
    den += (i - meanX) ** 2
  })
  const slope = den ? num / den : 0
  const offset = values.length - n
  const fitFrom = { i: offset, v: meanY - slope * meanX }
  const fitTo = projection
    ? { i: values.length - 1 + projection.weeks, v: projection.value }
    : { i: values.length - 1, v: meanY + slope * meanX }

  const last = values[values.length - 1]
  const gid = `g-${unitId}`

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" style={{ display: 'block' }}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.30" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {thresholds.map((s) => (
        <g key={s.label}>
          <line
            x1={padL}
            x2={W - padR}
            y1={y(s.value)}
            y2={y(s.value)}
            stroke={s.color}
            strokeWidth="1"
            strokeDasharray="3 4"
            opacity="0.65"
          />
          <text x={padL - 5} y={y(s.value) + 3.5} textAnchor="end" fontSize="8.5" fill={s.color} opacity="0.9">
            {s.label}
          </text>
        </g>
      ))}

      <polygon points={area} fill={`url(#${gid})`} />
      <line
        x1={x(fitFrom.i)}
        y1={y(fitFrom.v)}
        x2={x(fitTo.i)}
        y2={y(fitTo.v)}
        stroke="#bdeee7"
        strokeWidth="1.2"
        strokeDasharray="5 4"
        opacity="0.55"
      />
      <polyline points={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />

      {values.map((v, i) => (
        <circle key={i} cx={x(i)} cy={y(v)} r={i === values.length - 1 ? 3.4 : 1.9} fill={color} />
      ))}
      <text
        x={x(values.length - 1)}
        y={y(last) - 8}
        textAnchor={projection ? 'middle' : 'end'}
        fontSize="11"
        fontWeight="700"
        fill={color}
      >
        {last.toFixed(decimals)}
      </text>

      {projection && (
        <g>
          <circle
            cx={x(fitTo.i)}
            cy={y(projection.value)}
            r="3.6"
            fill="#0c2434"
            stroke="#bdeee7"
            strokeWidth="1.6"
          />
          <text
            x={x(fitTo.i)}
            y={y(projection.value) - 9}
            textAnchor="end"
            fontSize="10.5"
            fontWeight="700"
            fill="#bdeee7"
          >
            {projection.value.toFixed(decimals)}
          </text>
          <text x={W - padR + 3} y={H - 6} textAnchor="end" fontSize="8.5" fill="#8ea9b6">
            +{projection.weeks}w {t('chart.projected')}
          </text>
        </g>
      )}

      <text x={padL} y={H - 6} fontSize="8.5" fill="#64818f">
        {values.length - 1} {t('detail.weeksAgo')}
      </text>
      <text
        x={projection ? x(values.length - 1) : W - padR}
        y={H - 6}
        textAnchor={projection ? 'middle' : 'end'}
        fontSize="8.5"
        fill="#64818f"
      >
        {t('detail.now')}
      </text>
    </svg>
  )
}
