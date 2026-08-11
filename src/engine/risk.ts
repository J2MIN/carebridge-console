import type { Patient, Reading } from '../data/types'

// ---------------------------------------------------------------------------
// Rule-based triage engine.
//
// Two layers, mirroring the deck: (1) time-series trend detection on blood
// pressure and fasting glucose, (2) a weighted non-adherence / disengagement
// score. Every point that lands on a patient is attributable to one named
// factor, so the UI can always answer "why is this person at the top?".
//
// Thresholds follow WHO/Vietnam MoH primary-care cut-offs (SBP 140/160/180
// mmHg; fasting glucose 7.0/8.5/11.0 mmol/L). This is a triage aid, not a
// diagnosis: it only orders a worklist.
// ---------------------------------------------------------------------------

export type FactorCode =
  | 'bp_trend'
  | 'bp_spike'
  | 'bp_level'
  | 'glucose_trend'
  | 'glucose_level'
  | 'missed_visits'
  | 'adherence'
  | 'no_contact'
  | 'age'
  | 'comorbidity'

export type FactorLayer = 'timeseries' | 'adherence' | 'context'

export interface Factor {
  code: FactorCode
  layer: FactorLayer
  points: number
  params: Record<string, string | number>
}

export type RiskBand = 'critical' | 'high' | 'elevated' | 'watch' | 'routine'

export type ActionCode = 'urgent_visit' | 'reminder_call' | 'outreach_call' | 'routine_followup'

export interface Assessment {
  score: number
  band: RiskBand
  factors: Factor[]
  recommended: ActionCode
  /** Days of head start versus waiting for the next booked visit. */
  leadDays: number | null
}

const LAYER: Record<FactorCode, FactorLayer> = {
  bp_trend: 'timeseries',
  bp_spike: 'timeseries',
  bp_level: 'timeseries',
  glucose_trend: 'timeseries',
  glucose_level: 'timeseries',
  missed_visits: 'adherence',
  adherence: 'adherence',
  no_contact: 'adherence',
  age: 'context',
  comorbidity: 'context',
}

/** Least-squares slope per week over the supplied series (oldest first). */
function slopePerWeek(values: number[]): number {
  const n = values.length
  if (n < 3) return 0
  const meanX = (n - 1) / 2
  const meanY = values.reduce((a, b) => a + b, 0) / n
  let num = 0
  let den = 0
  for (let i = 0; i < n; i++) {
    num += (i - meanX) * (values[i] - meanY)
    den += (i - meanX) ** 2
  }
  return den === 0 ? 0 : num / den
}

function chronological(readings: Reading[]): Reading[] {
  return [...readings].sort((a, b) => b.weeksAgo - a.weeksAgo)
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

export function assess(p: Patient): Assessment {
  const series = chronological(p.readings)
  const factors: Factor[] = []
  const add = (code: FactorCode, points: number, params: Factor['params'] = {}) => {
    if (points > 0) factors.push({ code, layer: LAYER[code], points: Math.round(points), params })
  }

  // --- Layer 1: time-series trends -----------------------------------------
  const sbp = series.map((r) => r.sbp)
  // A single reading far above the recent baseline is an acute deviation, not a
  // trend — score it separately and keep it out of the trend window so the
  // rationale shown to the health worker stays truthful.
  const baseline = sbp.slice(-6, -1)
  const spikeDelta = baseline.length >= 4 ? sbp[sbp.length - 1] - median(baseline) : 0
  const acute = spikeDelta >= 25
  if (acute) add('bp_spike', 18, { delta: Math.round(spikeDelta), sbp: sbp[sbp.length - 1] })

  const window = (acute ? sbp.slice(0, -1) : sbp).slice(-6)
  const sbpSlope = slopePerWeek(window)
  if (sbpSlope >= 1.8) {
    const weeks = window.length - 1
    add('bp_trend', Math.min(28, sbpSlope * 5.5), {
      delta: Math.round(sbpSlope * weeks),
      weeks,
    })
  }

  const latestSbp = sbp[sbp.length - 1]
  const latestDbp = series[series.length - 1].dbp
  if (latestSbp >= 180) add('bp_level', 30, { sbp: latestSbp, dbp: latestDbp })
  else if (latestSbp >= 160) add('bp_level', 20, { sbp: latestSbp, dbp: latestDbp })
  else if (latestSbp >= 140) add('bp_level', 8, { sbp: latestSbp, dbp: latestDbp })

  const glu = series.map((r) => r.glucose).filter((g): g is number => g !== null)
  if (glu.length >= 3) {
    const gWindow = glu.slice(-6)
    const gSlope = slopePerWeek(gWindow)
    if (gSlope >= 0.22) {
      const weeks = gWindow.length - 1
      add('glucose_trend', Math.min(22, gSlope * 42), {
        delta: (gSlope * weeks).toFixed(1),
        weeks,
      })
    }
    const latestGlu = glu[glu.length - 1]
    if (latestGlu >= 11) add('glucose_level', 22, { glucose: latestGlu.toFixed(1) })
    else if (latestGlu >= 8.5) add('glucose_level', 12, { glucose: latestGlu.toFixed(1) })
    else if (latestGlu >= 7) add('glucose_level', 5, { glucose: latestGlu.toFixed(1) })
  }

  // --- Layer 2: engagement / non-adherence ---------------------------------
  if (p.missedVisits > 0) {
    add('missed_visits', Math.min(22, p.missedVisits * 9), { n: p.missedVisits })
  }
  if (p.adherence < 50) add('adherence', 20, { pct: p.adherence })
  else if (p.adherence < 70) add('adherence', 12, { pct: p.adherence })
  else if (p.adherence < 85) add('adherence', 5, { pct: p.adherence })

  if (p.daysSinceVisit >= 120) add('no_contact', 15, { days: p.daysSinceVisit })
  else if (p.daysSinceVisit >= 90) add('no_contact', 8, { days: p.daysSinceVisit })

  // --- Context modifiers: only amplify an existing signal ------------------
  const base = factors.reduce((a, f) => a + f.points, 0)
  if (base > 0) {
    if (p.age >= 65) add('age', 4, { age: p.age })
    if (p.conditions.length >= 2) add('comorbidity', 6, { n: p.conditions.length })
  }

  const score = Math.min(100, factors.reduce((a, f) => a + f.points, 0))
  const band: RiskBand =
    score >= 70 ? 'critical' : score >= 55 ? 'high' : score >= 40 ? 'elevated' : score >= 28 ? 'watch' : 'routine'

  factors.sort((a, b) => b.points - a.points)

  return { score, band, factors, recommended: recommend(factors, band), leadDays: p.daysToNextVisit }
}

function recommend(factors: Factor[], band: RiskBand): ActionCode {
  const has = (c: FactorCode) => factors.some((f) => f.code === c)
  const clinicalUrgent =
    has('bp_spike') ||
    factors.some((f) => f.code === 'bp_level' && f.points >= 20) ||
    factors.some((f) => f.code === 'glucose_level' && f.points >= 22)
  if (clinicalUrgent || band === 'critical') return 'urgent_visit'
  if (has('no_contact') || has('missed_visits')) return 'outreach_call'
  if (has('adherence')) return 'reminder_call'
  return 'routine_followup'
}

export const BAND_ORDER: RiskBand[] = ['critical', 'high', 'elevated', 'watch', 'routine']
