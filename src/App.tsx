import { useCallback, useEffect, useMemo, useState } from 'react'
import { PATIENTS, TOTAL_RECORDS } from './data/generate'
import type { Patient } from './data/types'
import { assess, type Assessment } from './engine/risk'
import { LANGS, LANG_LABEL, translate, type Lang } from './i18n'
import { LangContext, useT } from './lang'
import { BAND_COLOR, CHIP_CLASS, factorText } from './lib/display'
import type { Decision, DecisionCode } from './lib/decisions'
import { Registry } from './components/Registry'
import { ScanOverlay } from './components/ScanOverlay'
import { PatientDetail } from './components/PatientDetail'
import { Sparkline } from './components/Charts'

interface Entry {
  p: Patient
  a: Assessment
}

const PRIORITY_MIN = 40
const WATCH_MIN = 28
/** Minutes of chart review per patient — the assumption behind the workload KPI. */
const MIN_PER_CHART = 6

function detectLang(): Lang {
  const raw = (navigator.language || 'en').toLowerCase()
  if (raw.startsWith('ko')) return 'ko'
  if (raw.startsWith('vi')) return 'vi'
  return 'en'
}

export default function App() {
  const [lang, setLang] = useState<Lang>(detectLang)
  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => translate(lang, key, params),
    [lang],
  )

  const { priority, watch } = useMemo(() => {
    const scored: Entry[] = PATIENTS.map((p) => ({ p, a: assess(p) })).sort((x, y) => y.a.score - x.a.score)
    return {
      priority: scored.filter((s) => s.a.score >= PRIORITY_MIN),
      watch: scored.filter((s) => s.a.score >= WATCH_MIN && s.a.score < PRIORITY_MIN),
    }
  }, [])
  const flaggedCount = priority.length + watch.length

  const [phase, setPhase] = useState<'pre' | 'scanning' | 'post'>('pre')
  const [view, setView] = useState<'registry' | 'priority'>('registry')
  const [tab, setTab] = useState<'priority' | 'watch' | 'handled'>('priority')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [decisions, setDecisions] = useState<Decision[]>([])
  const [about, setAbout] = useState(false)

  const byId = useMemo(() => {
    const m = new Map<string, Entry>()
    for (const e of [...priority, ...watch]) m.set(e.p.id, e)
    return m
  }, [priority, watch])
  const decisionFor = useMemo(() => new Map(decisions.map((d) => [d.patientId, d])), [decisions])
  const selected = selectedId ? byId.get(selectedId) : undefined

  // Bring the sticky detail panel fully into view — its action buttons sit near
  // the bottom and would otherwise open below the fold on a laptop screen.
  useEffect(() => {
    if (!selectedId) return
    const el = document.getElementById('work')
    if (el) window.scrollTo({ top: Math.max(0, el.offsetTop - 84), behavior: 'smooth' })
  }, [selectedId])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAbout(false)
        setSelectedId(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const decide = (patient: Patient, code: DecisionCode, reasonKey?: string) => {
    setDecisions((prev) => [
      {
        patientId: patient.id,
        name: patient.name,
        code,
        reasonKey,
        at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev.filter((d) => d.patientId !== patient.id),
    ])
    setSelectedId(null)
  }

  const reset = () => {
    setDecisions([])
    setPhase('pre')
    setView('registry')
    setTab('priority')
    setSelectedId(null)
  }

  const open = (list: Entry[]) => list.filter((e) => !decisionFor.has(e.p.id))
  const handled = [...priority, ...watch].filter((e) => decisionFor.has(e.p.id))
  const visible = tab === 'priority' ? open(priority) : tab === 'watch' ? open(watch) : handled

  const hoursBefore = Math.round((TOTAL_RECORDS * MIN_PER_CHART) / 60)
  const hoursAfter = ((flaggedCount * MIN_PER_CHART) / 60).toFixed(1)

  return (
    <LangContext.Provider value={{ lang, t }}>
      <div className="app">
        <header className="topbar">
          <div className="brand">
            <span className="brand__mark">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M2 17c4.5 0 5.5-10 10-10s5.5 10 10 10" stroke="#04231f" strokeWidth="2.1" strokeLinecap="round" />
                <circle cx="12" cy="7" r="2.4" fill="#04231f" />
              </svg>
            </span>
            <div style={{ minWidth: 0 }}>
              <div className="brand__name">{t('app.name')}</div>
              <div className="brand__tag">{t('app.tagline')}</div>
            </div>
          </div>

          <div className="topbar__spacer" />

          <div className="station">
            {t('app.station')}
            <br />
            {t('app.role')}
          </div>

          <div className="langs">
            {LANGS.map((l) => (
              <button key={l} data-on={l === lang} onClick={() => setLang(l)}>
                {LANG_LABEL[l]}
              </button>
            ))}
          </div>

          <button className="ghost" onClick={() => setAbout(true)}>
            ⓘ {t('about.open')}
          </button>
          {phase === 'post' && (
            <button className="ghost" onClick={reset} title={t('common.reset')}>
              ↺<span className="ghost__text"> {t('common.reset')}</span>
            </button>
          )}
        </header>

        <div className="disclaimer">
          <b>●</b> {t('disclaimer')}
        </div>

        <main className="main">
          {phase === 'post' && (
            <>
              <div className="viewbar">
                <div className="segmented">
                  <button data-on={view === 'registry'} onClick={() => setView('registry')}>
                    {t('nav.registry')}
                  </button>
                  <button data-on={view === 'priority'} onClick={() => setView('priority')}>
                    ✦ {t('nav.priority')}
                  </button>
                </div>
              </div>

              <div className="kpis tnum">
                <Kpi label={t('kpi.records')} value={TOTAL_RECORDS.toLocaleString()} />
                <Kpi label={t('kpi.flagged')} value={String(flaggedCount)} />
                <Kpi label={t('kpi.today')} value={String(priority.length)} accent />
                <Kpi label={t('kpi.reviewed')} value={`${decisions.length}`} />
                <Kpi
                  label={t('kpi.workload')}
                  value={t('kpi.workload.value', { after: hoursAfter, before: hoursBefore })}
                  note={t('kpi.workload.note')}
                  small
                />
              </div>
            </>
          )}

          {view === 'registry' ? (
            <section>
              <h1 className="headline">{t('registry.title')}</h1>
              <p className="subline">{t('registry.sub', { n: TOTAL_RECORDS.toLocaleString() })}</p>
              <div className="notice">{t('registry.hint', { hours: hoursBefore })}</div>
              {phase !== 'scanning' && (
                <button
                  className={phase === 'pre' ? 'cta' : 'cta cta--ghost'}
                  onClick={() => setPhase('scanning')}
                >
                  ⚡ {phase === 'pre' ? t('registry.scan') : t('registry.rescan')}
                </button>
              )}
              <Registry patients={PATIENTS} />
            </section>
          ) : (
            <section>
              <h1 className="headline">{t('prio.title')}</h1>
              <p className="subline">
                {t('prio.sub', { n: priority.length, total: TOTAL_RECORDS.toLocaleString() })}
              </p>

              <div id="work" className={selected ? 'work work--split' : 'work'} style={{ marginTop: 18 }}>
                <div>
                  <div className="tabs">
                    <button data-on={tab === 'priority'} onClick={() => setTab('priority')}>
                      {t('prio.tab.priority')} · {open(priority).length}
                    </button>
                    <button data-on={tab === 'watch'} onClick={() => setTab('watch')}>
                      {t('prio.tab.watch')} · {open(watch).length}
                    </button>
                    <button data-on={tab === 'handled'} onClick={() => setTab('handled')}>
                      {t('prio.tab.handled')} · {handled.length}
                    </button>
                  </div>

                  {tab === 'watch' && <div className="notice" style={{ borderColor: 'var(--watch)' }}>{t('prio.watchNote')}</div>}

                  {visible.length === 0 ? (
                    <div className="empty">
                      {tab === 'priority'
                        ? t('prio.empty')
                        : tab === 'watch'
                          ? t('prio.watchEmpty')
                          : t('prio.handledEmpty')}
                    </div>
                  ) : (
                    <div className="queue">
                      {visible.map((e, i) => (
                        <Card
                          key={e.p.id}
                          entry={e}
                          rank={tab === 'handled' ? null : i + 1}
                          selected={selectedId === e.p.id}
                          handled={decisionFor.has(e.p.id)}
                          onOpen={() => setSelectedId(e.p.id)}
                        />
                      ))}
                    </div>
                  )}

                  <div className="log">
                    <div className="section__title">{t('log.title')}</div>
                    {decisions.length === 0 ? (
                      <p className="subline" style={{ fontSize: 12.5 }}>
                        {t('log.empty')}
                      </p>
                    ) : (
                      <ol>
                        {decisions.map((d) => (
                          <li key={d.patientId + d.at}>
                            <time>{d.at}</time>
                            <span>
                              <b>{d.name}</b> — {t(`action.done.${d.code}`)}
                              {d.reasonKey ? <span className="who"> · {t(d.reasonKey)}</span> : null}
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                </div>

                {selected && (
                  <PatientDetail
                    patient={selected.p}
                    assessment={selected.a}
                    decision={decisionFor.get(selected.p.id)}
                    onDecide={(code, reasonKey) => decide(selected.p, code, reasonKey)}
                    onClose={() => setSelectedId(null)}
                  />
                )}
              </div>
            </section>
          )}
        </main>

        {phase === 'scanning' && (
          <ScanOverlay
            total={TOTAL_RECORDS}
            flagged={flaggedCount}
            priority={priority.length}
            onOpen={() => {
              setPhase('post')
              setView('priority')
            }}
          />
        )}

        {about && <About onClose={() => setAbout(false)} />}
      </div>
    </LangContext.Provider>
  )
}

function Kpi({
  label,
  value,
  note,
  accent,
  small,
}: {
  label: string
  value: string
  note?: string
  accent?: boolean
  small?: boolean
}) {
  return (
    <div className={accent ? 'kpi kpi--accent' : 'kpi'}>
      <div className="kpi__label">{label}</div>
      <div className="kpi__value" style={small ? { fontSize: 16 } : undefined}>
        {value}
      </div>
      {note && <div className="kpi__note">{note}</div>}
    </div>
  )
}

function Card({
  entry: { p, a },
  rank,
  selected,
  handled,
  onOpen,
}: {
  entry: Entry
  rank: number | null
  selected: boolean
  handled: boolean
  onOpen: () => void
}) {
  const { t } = useT()
  const band = BAND_COLOR[a.band]
  const top = a.factors.slice(0, 2)
  const rest = a.factors.length - top.length
  const sbp = [...p.readings].sort((x, y) => y.weeksAgo - x.weeksAgo).map((r) => r.sbp)

  return (
    <button
      className="card"
      style={{ ['--band' as string]: band }}
      data-on={selected}
      data-handled={handled}
      onClick={onOpen}
    >
      <div className="score tnum">
        <b>{a.score}</b>
        <span>{rank ? `#${rank}` : t('card.score')}</span>
      </div>

      <div style={{ minWidth: 0 }}>
        <div className="card__name">{p.name}</div>
        <div className="card__meta">
          {p.age} · {p.conditions.map((c) => t(`cond.${c}`)).join(', ')} · {p.ward}
        </div>
        <div className="chips">
          {top.map((f) => (
            <span key={f.code} className={CHIP_CLASS[f.layer]}>
              {factorText(t, f)}
            </span>
          ))}
          {rest > 0 && <span className="chip chip--ctx">{t('card.more', { n: rest })}</span>}
        </div>
      </div>

      <div className="card__right">
        <span className="band" style={{ ['--band' as string]: band }}>
          {t(`band.${a.band}`)}
        </span>
        <Sparkline values={sbp} color={band} />
        <span style={{ fontSize: 11.5, color: handled ? 'var(--teal)' : 'var(--muted-2)' }}>
          {handled ? `✓ ${t('card.handled')}` : `${t('card.open')} →`}
        </span>
      </div>
    </button>
  )
}

function About({ onClose }: { onClose: () => void }) {
  const { t } = useT()
  return (
    <div className="mask" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{t('about.title')}</h2>
        <div className="abouts">
          {['b1', 'b2', 'b3', 'b4'].map((b) => (
            <div key={b} className="about">
              <h3>{t(`about.${b}.h`)}</h3>
              <p>{t(`about.${b}.b`)}</p>
            </div>
          ))}
        </div>
        <div className="modal__foot">
          <button className="cta cta--ghost" onClick={onClose}>
            {t('detail.close')}
          </button>
        </div>
        <div className="modal__credit">{t('about.footer')}</div>
      </div>
    </div>
  )
}
