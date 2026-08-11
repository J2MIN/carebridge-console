export type ConditionCode = 'HTN' | 'T2DM' | 'CKD' | 'DYS'

export interface Reading {
  /** Weeks before today: 11 = oldest, 0 = most recent. */
  weeksAgo: number
  date: string
  sbp: number
  dbp: number
  /** Fasting plasma glucose in mmol/L — null for patients without a diabetes diagnosis. */
  glucose: number | null
}

export interface Patient {
  id: string
  name: string
  age: number
  sex: 'M' | 'F'
  ward: string
  conditions: ConditionCode[]
  phone: string
  meds: string[]
  /** Refill-based medication adherence, percent. */
  adherence: number
  /** Scheduled visits not attended in the last 90 days. */
  missedVisits: number
  daysSinceVisit: number
  /** Days until the next already-scheduled visit — null when nothing is booked. */
  daysToNextVisit: number | null
  readings: Reading[]
}

/** Parameters a synthetic patient's 12-week series is generated from. */
export interface CaseSpec {
  name: string
  age: number
  sex: 'M' | 'F'
  ward: string
  conditions: ConditionCode[]
  sbpFrom: number
  sbpTo: number
  /** Optional single-reading spike applied to the most recent value. */
  spike?: number
  glucoseFrom?: number
  glucoseTo?: number
  adherence: number
  missedVisits: number
  daysSinceVisit: number
  daysToNextVisit: number | null
  meds: string[]
}
