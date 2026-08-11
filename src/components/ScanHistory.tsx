import type { ScanNight } from '../data/scanHistory'
import { useT } from '../lang'

/** Makes "it runs every night" visible instead of asserted. */
export function ScanHistory({ nights }: { nights: ScanNight[] }) {
  const { t } = useT()
  const max = Math.max(...nights.map((n) => n.flagged), 1)

  return (
    <section className="history">
      <div className="section__title">{t('history.title')}</div>
      <div className="history__bars">
        {nights.map((n) => (
          <div key={n.daysAgo} className="history__col" data-today={n.daysAgo === 0}>
            <span className="history__value tnum">{n.flagged}</span>
            <div className="history__track">
              <div className="history__bar" style={{ height: `${(n.flagged / max) * 100}%` }} />
            </div>
            <span className="history__label">{n.daysAgo === 0 ? t('history.today') : n.label}</span>
          </div>
        ))}
      </div>
      <p className="history__note">{t('history.note')}</p>
    </section>
  )
}
