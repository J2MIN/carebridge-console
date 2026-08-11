import { useEffect, useState } from 'react'
import { useT } from '../lang'

const STEP_KEYS = ['scan.step.collect', 'scan.step.timeseries', 'scan.step.risk', 'scan.step.rank']
const DURATION = 2600

interface Props {
  total: number
  flagged: number
  priority: number
  onOpen: () => void
}

/**
 * Makes the nightly batch visible. The counts are the real engine output that
 * has already been computed — the animation only paces how it is revealed.
 */
export function ScanOverlay({ total, flagged, priority, onOpen }: Props) {
  const { t } = useT()
  const [p, setP] = useState(0)

  // setInterval rather than requestAnimationFrame: rAF is suspended in a
  // background tab, which would leave the scan stuck forever if the presenter
  // switches windows mid-demo.
  useEffect(() => {
    const start = performance.now()
    const id = setInterval(() => {
      const next = Math.min(1, (performance.now() - start) / DURATION)
      setP(next)
      if (next >= 1) clearInterval(id)
    }, 40)
    return () => clearInterval(id)
  }, [])

  const done = p >= 1
  const stepIndex = Math.min(STEP_KEYS.length - 1, Math.floor(p * STEP_KEYS.length))
  const scanned = Math.round(total * Math.min(1, p / 0.55))
  const signals = p > 0.5 ? Math.round(flagged * Math.min(1, (p - 0.5) / 0.35)) : 0
  const prio = p > 0.78 ? Math.round(priority * Math.min(1, (p - 0.78) / 0.22)) : 0

  return (
    <div className="scanmask" role="dialog" aria-modal="true" aria-label={t('scan.title')}>
      <div className="scan">
        <h2 className="scan__title">{t('scan.title')}</h2>
        <p className="scan__sub">{t('scan.sub')}</p>

        <div className="scan__bar">
          <div className="scan__fill" style={{ width: `${p * 100}%` }} />
        </div>

        <ul className="scan__steps">
          {STEP_KEYS.map((k, i) => (
            <li key={k} data-state={done || i < stepIndex ? 'done' : i === stepIndex ? 'active' : 'idle'}>
              <span className="dot">{done || i < stepIndex ? '✓' : ''}</span>
              {t(k)}
            </li>
          ))}
        </ul>

        <div className="scan__stats tnum">
          <div className="scan__stat">
            <b>{scanned.toLocaleString()}</b>
            <span>{t('scan.records')}</span>
          </div>
          <div className="scan__stat scan__stat--flag">
            <b>{signals}</b>
            <span>{t('scan.signals')}</span>
          </div>
          <div className="scan__stat scan__stat--prio">
            <b>{prio}</b>
            <span>{t('scan.priority')}</span>
          </div>
        </div>

        {done && (
          <div className="scan__cta">
            <button className="cta" onClick={onOpen} autoFocus>
              {t('scan.open')} →
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
