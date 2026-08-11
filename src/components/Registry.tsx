import { useMemo, useState } from 'react'
import type { Patient } from '../data/types'
import { useT } from '../lang'
import { maskName } from '../lib/mask'

const PAGE = 200

/**
 * The "before" screen: a complete, correct, entirely unhelpful registry. It
 * deliberately carries no risk signal — that absence is the problem statement.
 */
export function Registry({ patients, masked }: { patients: Patient[]; masked: boolean }) {
  const { t } = useT()
  const [q, setQ] = useState('')
  const [limit, setLimit] = useState(PAGE)

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return patients
    return patients.filter(
      (p) => p.name.toLowerCase().includes(needle) || p.id.toLowerCase().includes(needle),
    )
  }, [patients, q])

  const rows = filtered.slice(0, limit)

  return (
    <>
      <div className="toolbar">
        <input
          className="search"
          placeholder={t('registry.search')}
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setLimit(PAGE)
          }}
        />
        <span className="count tnum">
          {t('registry.showing', { shown: rows.length.toLocaleString(), total: filtered.length.toLocaleString() })}
        </span>
      </div>

      <div className="tablewrap">
        <div
          className="tablescroll"
          onScroll={(e) => {
            const el = e.currentTarget
            if (el.scrollHeight - el.scrollTop - el.clientHeight < 240 && limit < filtered.length) {
              setLimit((n) => n + PAGE)
            }
          }}
        >
          <table>
            <thead>
              <tr>
                <th>{t('registry.col.id')}</th>
                <th>{t('registry.col.name')}</th>
                <th>{t('registry.col.age')}</th>
                <th>{t('registry.col.ward')}</th>
                <th>{t('registry.col.cond')}</th>
                <th>{t('registry.col.last')}</th>
                <th>{t('registry.col.next')}</th>
                <th>{t('registry.col.adh')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className="mono">{p.id}</td>
                  <td>{maskName(p.name, masked)}</td>
                  <td className="tnum">{p.age}</td>
                  <td style={{ color: 'var(--muted)' }}>{p.ward}</td>
                  <td>
                    {p.conditions.map((c) => (
                      <span key={c} className="pill pill--dim">
                        {c}
                      </span>
                    ))}
                  </td>
                  <td className="tnum">{t('detail.daysAgo', { n: p.daysSinceVisit })}</td>
                  <td className="tnum">
                    {p.daysToNextVisit === null ? '—' : t('detail.inDays', { n: p.daysToNextVisit })}
                  </td>
                  <td className="tnum">{p.adherence}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
