import { useEffect, useRef, useState } from 'react'
import type { Patient } from '../data/types'
import type { Assessment } from '../engine/risk'
import { BAND_COLOR, factorText } from '../lib/display'
import { DISMISS_REASONS, type DecisionCode, type Decision } from '../lib/decisions'
import { useT } from '../lang'
import { TrendChart } from './Charts'
import { SmsPreview } from './SmsPreview'

interface Props {
  patient: Patient
  assessment: Assessment
  /** Patient name after the name-hiding toggle has been applied. */
  displayName: string
  decision?: Decision
  onDecide: (code: DecisionCode, reasonKey?: string) => void
  onClose: () => void
}

const LAYER_LABEL = {
  timeseries: 'detail.layer.timeseries',
  adherence: 'detail.layer.adherence',
  context: 'detail.layer.context',
} as const

const ACTION_FOR_REC: Record<Assessment['recommended'], DecisionCode> = {
  urgent_visit: 'schedule',
  reminder_call: 'reminder',
  outreach_call: 'call',
  routine_followup: 'call',
}

export function PatientDetail({
  patient: p,
  assessment: a,
  displayName,
  decision,
  onDecide,
  onClose,
}: Props) {
  const { t } = useT()
  const [dismissing, setDismissing] = useState(false)
  const [sending, setSending] = useState(false)
  const rootRef = useRef<HTMLElement>(null)
  // Move focus into the panel when it opens — on mobile it covers the screen.
  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true })
  }, [p.id])
  const band = BAND_COLOR[a.band]
  const series = [...p.readings].sort((x, y) => y.weeksAgo - x.weeksAgo)
  const glucose = series.map((r) => r.glucose).filter((g): g is number => g !== null)
  const primary = ACTION_FOR_REC[a.recommended]
  const maxPts = Math.max(...a.factors.map((f) => f.points), 1)
  const sbpProjection =
    a.projection && a.projection.sbp !== null ? { value: a.projection.sbp, weeks: a.projection.weeks } : null
  const gluProjection =
    a.projection && a.projection.glucose !== null
      ? { value: a.projection.glucose, weeks: a.projection.weeks }
      : null

  return (
    <aside
      className="detail"
      ref={rootRef}
      tabIndex={-1}
      role="region"
      aria-label={displayName}
      style={{ ['--band' as string]: band }}
    >
      <div className="detail__head">
        <div>
          <h2>{displayName}</h2>
          <p>
            {p.age} · {p.sex === 'F' ? '♀' : '♂'} · {p.ward} · <span className="mono">{p.id}</span>
          </p>
        </div>
        <button className="detail__close" onClick={onClose}>
          {t('detail.close')} ✕
        </button>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
        <span className="band" style={{ ['--band' as string]: band }}>
          {t(`band.${a.band}`)}
        </span>
        <span className="tnum" style={{ fontSize: 13, color: 'var(--muted)' }}>
          {t('card.score')} <b style={{ color: band, fontSize: 16 }}>{a.score}</b>/100
        </span>
        {p.conditions.map((c) => (
          <span key={c} className="pill">
            {t(`cond.${c}`)}
          </span>
        ))}
      </div>

      <div className="section">
        <span className="lead">
          ⏱{' '}
          {a.leadDays === null ? t('detail.leadNone') : t('detail.lead', { n: a.leadDays })}
        </span>
      </div>

      <div className="section">
        <div className="section__title">{t('detail.rationale')}</div>
        <div className="factors">
          {a.factors.map((f) => (
            <div key={f.code} className="factor">
              <div>
                <div className="factor__text">{factorText(t, f)}</div>
                <span className="factor__layer">{t(LAYER_LABEL[f.layer])}</span>
              </div>
              <div className="factor__pts tnum">
                <span className="factor__bar">
                  <i style={{ width: `${(f.points / maxPts) * 100}%` }} />
                </span>
                +{f.points} {t('detail.pts')}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="section">
        <div className="section__title">{t('detail.dropout')}</div>
        <div className="meter">
          <div className="meter__head">
            <span className="meter__value tnum" data-hot={a.dropoutRisk >= 60}>
              {a.dropoutRisk}%
            </span>
            <div className="meter__track">
              <div
                className="meter__fill"
                data-hot={a.dropoutRisk >= 60}
                style={{ width: `${a.dropoutRisk}%` }}
              />
            </div>
          </div>
          <p className="meter__note">{t('detail.dropoutNote')}</p>
        </div>
      </div>

      <div className="section">
        <div className="section__title">{t('detail.bpChart')}</div>
        <div className="chart">
          <TrendChart
            values={series.map((r) => r.sbp)}
            color="var(--coral)"
            unitId={`sbp-${p.id}`}
            projection={sbpProjection}
            thresholds={[
              { value: 140, label: '140', color: '#ffd166' },
              { value: 180, label: '180', color: '#ff6b5f' },
            ]}
          />
          {sbpProjection && (
            <p className="chart__note">
              ↗ {t('detail.projection', { sbp: sbpProjection.value, weeks: sbpProjection.weeks })}
            </p>
          )}
        </div>
      </div>

      {glucose.length > 0 && (
        <div className="section">
          <div className="section__title">{t('detail.gluChart')}</div>
          <div className="chart">
            <TrendChart
              values={glucose}
              color="var(--blue)"
              decimals={1}
              unitId={`glu-${p.id}`}
              projection={gluProjection}
              thresholds={[
                { value: 7, label: '7.0', color: '#ffd166' },
                { value: 11, label: '11.0', color: '#ff6b5f' },
              ]}
            />
            {gluProjection && (
              <p className="chart__note">
                ↗{' '}
                {t('detail.projectionGlu', {
                  glucose: gluProjection.value.toFixed(1),
                  weeks: gluProjection.weeks,
                })}
              </p>
            )}
          </div>
        </div>
      )}

      <div className="section">
        <div className="section__title">{t('detail.profile')}</div>
        <div className="grid2">
          <div className="field">
            <div className="field__label">{t('detail.meds')}</div>
            <div className="field__value">{p.meds.join(' · ')}</div>
          </div>
          <div className="field">
            <div className="field__label">{t('detail.adherence')}</div>
            <div className="field__value tnum">{p.adherence}%</div>
          </div>
          <div className="field">
            <div className="field__label">{t('detail.lastVisit')}</div>
            <div className="field__value tnum">{t('detail.daysAgo', { n: p.daysSinceVisit })}</div>
          </div>
          <div className="field">
            <div className="field__label">{t('detail.nextVisit')}</div>
            <div className="field__value tnum">
              {p.daysToNextVisit === null ? t('detail.noNext') : t('detail.inDays', { n: p.daysToNextVisit })}
            </div>
          </div>
          <div className="field">
            <div className="field__label">{t('detail.phone')}</div>
            <div className="field__value mono" style={{ fontSize: 13 }}>
              {p.phone}
            </div>
          </div>
        </div>
      </div>

      <div className="section detail__foot">
        <div className="section__title">{t('detail.decision')}</div>
        {decision ? (
          <div className="done">
            ✓ {t(`action.done.${decision.code}`)}
            {decision.reasonKey ? ` — ${t(decision.reasonKey)}` : ''}
          </div>
        ) : (
          <>
            <div className="rec">💡 {t(`rec.${a.recommended}`)}</div>
            <div className="actions">
              <button
                className={primary === 'schedule' ? 'act act--primary' : 'act'}
                onClick={() => onDecide('schedule')}
              >
                📅 {t('action.schedule')}
              </button>
              <button
                className={primary === 'call' ? 'act act--primary' : 'act'}
                onClick={() => onDecide('call')}
              >
                📞 {t('action.call')}
              </button>
              <button
                className={primary === 'reminder' ? 'act act--primary' : 'act'}
                onClick={() => setSending(true)}
              >
                💬 {t('action.reminder')}
              </button>
              <button className="act act--muted" onClick={() => setDismissing(true)}>
                ✕ {t('action.dismiss')}
              </button>
            </div>
            <p className="guard">{t('detail.notDiagnosis')}</p>
          </>
        )}
      </div>

      {dismissing && (
        <DismissDialog
          onCancel={() => setDismissing(false)}
          onConfirm={(reasonKey) => {
            setDismissing(false)
            onDecide('dismiss', reasonKey)
          }}
        />
      )}

      {sending && (
        <SmsPreview
          patient={p}
          displayName={displayName}
          onCancel={() => setSending(false)}
          onSend={() => {
            setSending(false)
            onDecide('reminder')
          }}
        />
      )}
    </aside>
  )
}

function DismissDialog({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void
  onConfirm: (reasonKey: string) => void
}) {
  const { t } = useT()
  const [picked, setPicked] = useState<string | null>(null)
  const firstRef = useRef<HTMLButtonElement>(null)
  useEffect(() => firstRef.current?.focus(), [])
  return (
    <div
      className="mask"
      role="dialog"
      aria-modal="true"
      aria-label={t('dismiss.title')}
      // Escape must close this dialog, not the whole patient panel behind it.
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          onCancel()
        }
      }}
    >
      <div className="modal">
        <h2>{t('dismiss.title')}</h2>
        <p>{t('dismiss.body')}</p>
        <div className="reasons">
          {DISMISS_REASONS.map((r, i) => (
            <button
              key={r}
              ref={i === 0 ? firstRef : undefined}
              className="reason"
              data-on={picked === r}
              onClick={() => setPicked(r)}
            >
              {t(r)}
            </button>
          ))}
        </div>
        <div className="modal__foot">
          <button className="ghost" onClick={onCancel}>
            {t('common.cancel')}
          </button>
          <button className="cta" disabled={!picked} onClick={() => picked && onConfirm(picked)}>
            {t('dismiss.confirm')}
          </button>
        </div>
      </div>
    </div>
  )
}
