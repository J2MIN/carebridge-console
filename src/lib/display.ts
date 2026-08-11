import type { Factor, FactorLayer, RiskBand } from '../engine/risk'
import type { LangValue } from '../lang'

export const BAND_COLOR: Record<RiskBand, string> = {
  critical: 'var(--critical)',
  high: 'var(--high)',
  elevated: 'var(--elevated)',
  watch: 'var(--watch)',
  routine: 'var(--routine)',
}

export const CHIP_CLASS: Record<FactorLayer, string> = {
  timeseries: 'chip chip--ts',
  adherence: 'chip chip--ad',
  context: 'chip chip--ctx',
}

export function factorText(t: LangValue['t'], f: Factor): string {
  return t(`f.${f.code}`, f.params)
}

export function relativeDays(t: LangValue['t'], days: number | null, future = false): string {
  if (days === null) return t('detail.noNext')
  return future ? t('detail.inDays', { n: days }) : t('detail.daysAgo', { n: days })
}
