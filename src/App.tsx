import { useCallback, useEffect, useMemo, useState } from 'react'
import { PATIENTS, TOTAL_RECORDS } from './data/generate'
import { scanHistory } from './data/scanHistory'
import type { Patient } from './data/types'
import { assess, type Assessment } from './engine/risk'
import { LANGS, LANG_LABEL, translate, type Lang } from './i18n'
import { LangContext, useT } from './lang'
import { BAND_COLOR, CHIP_CLASS, factorText } from './lib/display'
import { maskName } from './lib/mask'
import { DISMISS_REASONS, type Decision, type DecisionCode } from './lib/decisions'
import { Registry } from './components/Registry'
import { ScanOverlay } from './components/ScanOverlay'
import { ScanHistory } from './components/ScanHistory'
import { PatientDetail } from './components/PatientDetail'
import { Sparkline } from './components/Charts'

interface Entry {
  p: Patient
  a: Assessment
}

interface Access {
  patientId: string
  name: string
  at: string
}

const PRIORITY_MIN = 40
const WATCH_MIN = 28
/** Minutes of chart review per patient — the assumption behind the workload KPI. */
const MIN_PER_CHART = 6
/** The nightly batch window; shown as the last sync time. */
const SYNC_TIME = '02:14'
/** Health workers assigned to this ward station — the caseload denominator. */
const STAFF_COUNT = 3
/** Slide 12, listed without per-person role claims (the deck splits three roles across seven). */
const TEAM = [
  'NGUYỄN VÕ NHẬT HUY',
  'TRẦN THỊ BẠCH DƯƠNG',
  'TRỊNH GIA HÂN',
  'TRẦN NGUYỄN VÂN ANH',
  'NGUYỄN THỊ NHƯ QUỲNH',
  '김지민 (KIM JIMIN)',
  '김채영 (KIM CHAEYOUNG)',
]
const NARROW = '(max-width: 1079px)'

function detectLang(): Lang {
  const raw = (navigator.language || 'en').toLowerCase()
  if (raw.startsWith('ko')) return 'ko'
  if (raw.startsWith('vi')) return 'vi'
  return 'en'
}

function now(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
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
  const noVisitCount = priority.filter((e) => e.p.daysToNextVisit === null).length

  const [phase, setPhase] = useState<'pre' | 'scanning' | 'post'>('pre')
  const [view, setView] = useState<'registry' | 'priority'>('registry')
  const [tab, setTab] = useState<'priority' | 'watch' | 'handled'>('priority')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [decisions, setDecisions] = useState<Decision[]>([])
  const [accesses, setAccesses] = useState<Access[]>([])
  const [about, setAbout] = useState(false)
  const [masked, setMasked] = useState(false)
  const [status, setStatus] = useState('')
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches)

  const byId = useMemo(() => {
    const m = new Map<string, Entry>()
    for (const e of [...priority, ...watch]) m.set(e.p.id, e)
    return m
  }, [priority, watch])
  const decisionFor = useMemo(() => new Map(decisions.map((d) => [d.patientId, d])), [decisions])
  const selected = selectedId ? byId.get(selectedId) : undefined

  const show = useCallback((name: string) => maskName(name, masked), [masked])

  const open = useCallback(
    (list: Entry[]) => list.filter((e) => !decisionFor.has(e.p.id)),
    [decisionFor],
  )
  const handled = useMemo(
    () => [...priority, ...watch].filter((e) => decisionFor.has(e.p.id)),
    [priority, watch, decisionFor],
  )
  const visible = useMemo(
    () => (tab === 'priority' ? open(priority) : tab === 'watch' ? open(watch) : handled),
    [tab, open, priority, watch, handled],
  )

  const openPatient = useCallback(
    (e: Entry) => {
      setSelectedId(e.p.id)
      // Opening a record is an access event, and the demo says so out loud.
      setAccesses((prev) =>
        prev[0]?.patientId === e.p.id ? prev : [{ patientId: e.p.id, name: e.p.name, at: now() }, ...prev],
      )
    },
    [],
  )

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  useEffect(() => {
    const mq = window.matchMedia(NARROW)
    const onChange = (ev: MediaQueryListEvent) => setNarrow(ev.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  // The detail panel covers the whole screen on narrow viewports, so the page
  // behind it must not scroll.
  useEffect(() => {
    const lock = about || (selectedId !== null && narrow)
    document.body.style.overflow = lock ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [about, selectedId, narrow])

  // Bring the sticky detail panel fully into view — its action buttons sit near
  // the bottom and would otherwise open below the fold on a laptop screen.
  useEffect(() => {
    if (!selectedId || narrow) return
    const el = document.getElementById('work')
    if (el) window.scrollTo({ top: Math.max(0, el.offsetTop - 84), behavior: 'smooth' })
  }, [selectedId, narrow])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return
      if (e.key === 'Escape') {
        if (about) setAbout(false)
        else setSelectedId(null)
        return
      }
      if (phase !== 'post' || view !== 'priority' || about) return
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      if (visible.length === 0) return
      e.preventDefault()
      const i = visible.findIndex((v) => v.p.id === selectedId)
      if (i === -1) {
        openPatient(visible[0])
        return
      }
      const next = e.key === 'ArrowDown' ? Math.min(visible.length - 1, i + 1) : Math.max(0, i - 1)
      openPatient(visible[next])
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [about, phase, view, visible, selectedId, openPatient])

  const decide = (patient: Patient, code: DecisionCode, reasonKey?: string) => {
    setDecisions((prev) => [
      { patientId: patient.id, name: patient.name, code, reasonKey, at: now() },
      ...prev.filter((d) => d.patientId !== patient.id),
    ])
    setSelectedId(null)
    setStatus(`${show(patient.name)} — ${t(`action.done.${code}`)}`)
  }

  const reset = () => {
    setDecisions([])
    setAccesses([])
    setPhase('pre')
    setView('registry')
    setTab('priority')
    setSelectedId(null)
    setStatus('')
  }

  const hoursBefore = Math.round((TOTAL_RECORDS * MIN_PER_CHART) / 60)
  const hoursAfter = ((flaggedCount * MIN_PER_CHART) / 60).toFixed(1)
  // Head start only means something for patients who had a visit booked at all.
  const withVisit = priority.filter((e) => e.a.leadDays !== null)
  const avgLead = withVisit.length
    ? Math.round(withVisit.reduce((sum, e) => sum + (e.a.leadDays ?? 0), 0) / withVisit.length)
    : 0
  const nights = useMemo(() => scanHistory(flaggedCount, lang), [flaggedCount, lang])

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
              <button key={l} data-on={l === lang} onClick={() => setLang(l)} lang={l}>
                {LANG_LABEL[l]}
              </button>
            ))}
          </div>

          <button
            className="ghost"
            onClick={() => setMasked((m) => !m)}
            aria-pressed={masked}
            title={masked ? t('mask.off') : t('mask.on')}
          >
            <EyeIcon off={masked} />
            <span className="ghost__text"> {masked ? t('mask.off') : t('mask.on')}</span>
          </button>

          <button className="ghost" onClick={() => setAbout(true)}>
            ⓘ<span className="ghost__text"> {t('about.open')}</span>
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

        <div className="sources">
          <span className="sources__dot" aria-hidden="true" />
          <b>{t('sources.label')}</b>
          <span>{t('sources.list')}</span>
          <span className="sources__sync tnum">{t('sources.sync', { time: SYNC_TIME })}</span>
        </div>

        <div className="sr-only" role="status" aria-live="polite">
          {status}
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
                  label={t('kpi.lead')}
                  value={t('kpi.lead.value', { n: avgLead })}
                  note={t('kpi.lead.note')}
                />
                <Kpi
                  label={t('kpi.workload')}
                  value={t('kpi.workload.value', { after: hoursAfter, before: hoursBefore })}
                  note={t('kpi.workload.note')}
                  small
                />
              </div>

              <ScanHistory nights={nights} />
            </>
          )}

          {view === 'registry' ? (
            <section>
              <h1 className="headline">{t('registry.title')}</h1>
              <p className="subline">
                {t('registry.sub', { n: TOTAL_RECORDS.toLocaleString() })}
                <span className="caseload">
                  {t('registry.caseload', { n: Math.round(TOTAL_RECORDS / STAFF_COUNT) })}
                </span>
              </p>
              <div className="notice">{t('registry.hint', { hours: hoursBefore })}</div>
              <VietnamStats />
              {phase !== 'scanning' && (
                <button
                  className={phase === 'pre' ? 'cta' : 'cta cta--ghost'}
                  onClick={() => setPhase('scanning')}
                >
                  ⚡ {phase === 'pre' ? t('registry.scan') : t('registry.rescan')}
                </button>
              )}
              <Registry patients={PATIENTS} masked={masked} />
            </section>
          ) : (
            <section>
              <h1 className="headline">{t('prio.title')}</h1>
              <p className="subline">
                {t('prio.sub', { n: priority.length, total: TOTAL_RECORDS.toLocaleString() })}
              </p>

              {noVisitCount > 0 && (
                <div className="callout">
                  <span className="callout__icon" aria-hidden="true">
                    !
                  </span>
                  {t('banner.invisible', { n: noVisitCount })}
                </div>
              )}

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
                    <span className="kbdhint">{t('a11y.hint')}</span>
                  </div>

                  {tab === 'watch' && <div className="notice notice--watch">{t('prio.watchNote')}</div>}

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
                          displayName={show(e.p.name)}
                          rank={tab === 'handled' ? null : i + 1}
                          selected={selectedId === e.p.id}
                          handled={decisionFor.has(e.p.id)}
                          onOpen={() => openPatient(e)}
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
                              <b>{show(d.name)}</b> — {t(`action.done.${d.code}`)}
                              {d.reasonKey ? <span className="who"> · {t(d.reasonKey)}</span> : null}
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>

                  <FeedbackLoop decisions={decisions} />
                  <AccessLog accesses={accesses} show={show} />
                </div>

                {selected && (
                  <PatientDetail
                    patient={selected.p}
                    assessment={selected.a}
                    displayName={show(selected.p.name)}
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
              setStatus(t('a11y.scanDone', { n: priority.length }))
            }}
          />
        )}

        {about && <About onClose={() => setAbout(false)} />}
      </div>
    </LangContext.Provider>
  )
}

/** Drawn rather than an emoji: the sunglasses glyph renders inconsistently. */
function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ verticalAlign: '-2px' }}>
      <path
        d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="2.6" stroke="currentColor" strokeWidth="1.8" />
      {off && <path d="M4 20 20 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />}
    </svg>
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
  displayName,
  rank,
  selected,
  handled,
  onOpen,
}: {
  entry: Entry
  displayName: string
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
        <div className="card__name">
          {displayName}
          {p.daysToNextVisit === null && <span className="pill pill--warn">{t('card.noVisit')}</span>}
        </div>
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

/** Turns overrides into an operational signal instead of a dead-end click. */
function FeedbackLoop({ decisions }: { decisions: Decision[] }) {
  const { t } = useT()
  const counts = new Map<string, number>()
  for (const d of decisions) {
    if (d.code === 'dismiss' && d.reasonKey) counts.set(d.reasonKey, (counts.get(d.reasonKey) ?? 0) + 1)
  }
  if (counts.size === 0) return null

  const ACTION: Record<string, string> = {
    'dismiss.reason.device': 'fb.action.device',
    'dismiss.reason.contacted': 'fb.action.contacted',
    'dismiss.reason.specialist': 'fb.action.specialist',
    'dismiss.reason.clinical': 'fb.action.clinical',
  }

  return (
    <div className="log">
      <div className="section__title">{t('fb.title')}</div>
      <ul className="fb">
        {DISMISS_REASONS.filter((r) => counts.has(r)).map((r) => {
          const n = counts.get(r)!
          return (
            <li key={r} data-hot={n >= 2}>
              <span className="fb__count tnum">{n}</span>
              <span>
                {t(r)}
                {n >= 2 && <b className="fb__action"> {t(ACTION[r], { n })}</b>}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="fb__hint">{t('fb.hint')}</p>
    </div>
  )
}

function AccessLog({ accesses, show }: { accesses: Access[]; show: (n: string) => string }) {
  const { t } = useT()
  if (accesses.length === 0) return null
  return (
    <div className="log">
      <div className="section__title">
        {t('access.title')} · {accesses.length}
      </div>
      <ol>
        {accesses.slice(0, 5).map((a) => (
          <li key={a.patientId + a.at}>
            <time>{a.at}</time>
            <span className="who">{t('access.entry', { name: show(a.name) })}</span>
          </li>
        ))}
      </ol>
      <p className="fb__hint">{t('access.note')}</p>
    </div>
  )
}

/** The deck's slide 3 numbers, on screen rather than only in the talk track. */
function VietnamStats() {
  const { t } = useT()
  return (
    <div className="stats">
      <div className="stats__title">{t('stats.title')}</div>
      <ul>
        <li>
          <b>70%+</b> {t('stats.ncd')}
        </li>
        <li>
          <b>77%</b> {t('stats.deaths')}
        </li>
        <li>
          <b>56.9%</b> {t('stats.htn')}
        </li>
        <li>
          <b>70%</b> {t('stats.dm')}
        </li>
      </ul>
      <p className="stats__source">{t('stats.source')}</p>
    </div>
  )
}

function About({ onClose }: { onClose: () => void }) {
  const { t } = useT()
  return (
    <div className="mask" role="dialog" aria-modal="true" aria-label={t('about.title')} onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{t('about.title')}</h2>
        <div className="abouts">
          {['b0', 'b1', 'b2', 'b3', 'b5', 'b4'].map((b) => (
            <div key={b} className="about">
              <h3>{t(`about.${b}.h`)}</h3>
              <p>{t(`about.${b}.b`)}</p>
            </div>
          ))}
          <div className="about">
            <h3>{t('about.team.h')}</h3>
            <p>{t('about.team.roles')}</p>
            <ul className="team">
              {TEAM.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="modal__foot">
          <button className="cta cta--ghost" onClick={onClose} autoFocus>
            {t('detail.close')}
          </button>
        </div>
        <div className="modal__credit">{t('about.footer')}</div>
      </div>
    </div>
  )
}
