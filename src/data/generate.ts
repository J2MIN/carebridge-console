import { mulberry32, pick, intRange, range } from '../lib/prng'
import type { CaseSpec, ConditionCode, Patient, Reading } from './types'

// ---------------------------------------------------------------------------
// Synthetic patient registry. No real person, no real record.
//
// The 18 flagged cases are authored so the demo tells a stable story; the
// remaining ~1,220 records are generated from a fixed seed as well-controlled
// patients, which is what makes the "needle in a haystack" point honest — the
// engine really does have to sift through all of them.
// ---------------------------------------------------------------------------

export const WEEKS = 12

// One ward station serves one ward, so every patient lives in a neighbourhood
// cluster (khu phố) of Phường 11, Bình Thạnh — not scattered across the city.
const WARDS = [
  'Khu phố 1',
  'Khu phố 2',
  'Khu phố 3',
  'Khu phố 4',
  'Khu phố 5',
  'Khu phố 6',
  'Khu phố 7',
  'Khu phố 8',
]

const FAMILY = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý', 'Trịnh']
const MIDDLE_M = ['Văn', 'Hữu', 'Minh', 'Quang', 'Đức', 'Thanh', 'Công']
const MIDDLE_F = ['Thị', 'Ngọc', 'Kim', 'Thanh', 'Minh', 'Thu']
const GIVEN_M = ['An', 'Bình', 'Cường', 'Dũng', 'Hải', 'Hiếu', 'Hùng', 'Khanh', 'Lâm', 'Nam', 'Phúc', 'Quân', 'Sơn', 'Tâm', 'Thắng', 'Tuấn', 'Vinh', 'Đạt']
const GIVEN_F = ['Ánh', 'Chi', 'Dung', 'Hà', 'Hạnh', 'Hoa', 'Hương', 'Lan', 'Linh', 'Mai', 'Nga', 'Nhung', 'Oanh', 'Thảo', 'Thu', 'Trang', 'Vân', 'Yến']

const MEDS_HTN = ['Amlodipine 5 mg', 'Losartan 50 mg', 'Enalapril 10 mg', 'Hydrochlorothiazide 12.5 mg']
const MEDS_DM = ['Metformin 500 mg', 'Gliclazide 30 mg', 'Insulin glargine']
const MEDS_DYS = ['Atorvastatin 20 mg']

function isoDaysAgo(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString().slice(0, 10)
}

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/**
 * Builds a 12-week weekly series that interpolates from `*From` to `*To` with
 * bounded noise. The most recent reading carries no noise so authored
 * thresholds (e.g. "latest SBP is 184") hold exactly.
 */
function buildReadings(spec: CaseSpec, id: string): Reading[] {
  const rnd = mulberry32(hash(id))
  const out: Reading[] = []
  const diabetic = spec.glucoseFrom !== undefined && spec.glucoseTo !== undefined
  for (let i = 0; i < WEEKS; i++) {
    const weeksAgo = WEEKS - 1 - i
    const t = i / (WEEKS - 1)
    const last = weeksAgo === 0
    const jitterSbp = last ? 0 : range(rnd, -3.2, 3.2)
    let sbp = spec.sbpFrom + (spec.sbpTo - spec.sbpFrom) * t + jitterSbp
    if (last && spec.spike) sbp += spec.spike
    const dbp = sbp * 0.5 + 14 + (last ? 0 : range(rnd, -2.5, 2.5))
    let glucose: number | null = null
    if (diabetic) {
      const jitterGlu = last ? 0 : range(rnd, -0.28, 0.28)
      glucose = Math.round((spec.glucoseFrom! + (spec.glucoseTo! - spec.glucoseFrom!) * t + jitterGlu) * 10) / 10
    }
    out.push({
      weeksAgo,
      date: isoDaysAgo(weeksAgo * 7),
      sbp: Math.round(sbp),
      dbp: Math.round(dbp),
      glucose,
    })
  }
  return out
}

function toPatient(spec: CaseSpec, index: number): Patient {
  const id = `HS-${String(10_000 + index * 7).slice(0, 5)}`
  const rnd = mulberry32(hash(id) ^ 0x9e3779b9)
  return {
    id,
    name: spec.name,
    age: spec.age,
    sex: spec.sex,
    ward: spec.ward,
    conditions: spec.conditions,
    phone: `09${intRange(rnd, 10, 89)} ${intRange(rnd, 100, 999)} ${intRange(rnd, 100, 999)}`,
    meds: spec.meds,
    adherence: spec.adherence,
    missedVisits: spec.missedVisits,
    daysSinceVisit: spec.daysSinceVisit,
    daysToNextVisit: spec.daysToNextVisit,
    readings: buildReadings(spec, id),
  }
}

// --- The 18 authored cases -------------------------------------------------
// 12 cross the priority threshold, 6 land on the watchlist.
const CASES: CaseSpec[] = [
  {
    name: 'Trần Văn Hải', age: 68, sex: 'M', ward: WARDS[0], conditions: ['HTN', 'T2DM'],
    sbpFrom: 138, sbpTo: 184, glucoseFrom: 6.9, glucoseTo: 8.2,
    adherence: 71, missedVisits: 1, daysSinceVisit: 34, daysToNextVisit: 26,
    meds: ['Amlodipine 5 mg', 'Metformin 500 mg'],
  },
  {
    name: 'Phạm Thị Hồng', age: 62, sex: 'F', ward: WARDS[3], conditions: ['HTN', 'T2DM'],
    sbpFrom: 142, sbpTo: 152, glucoseFrom: 7.6, glucoseTo: 8.8,
    adherence: 61, missedVisits: 3, daysSinceVisit: 148, daysToNextVisit: null,
    meds: ['Losartan 50 mg', 'Metformin 500 mg'],
  },
  {
    name: 'Lê Minh Tuấn', age: 57, sex: 'M', ward: WARDS[1], conditions: ['T2DM'],
    sbpFrom: 128, sbpTo: 134, glucoseFrom: 7.2, glucoseTo: 12.8,
    adherence: 55, missedVisits: 1, daysSinceVisit: 41, daysToNextVisit: 33,
    meds: ['Metformin 500 mg', 'Gliclazide 30 mg'],
  },
  {
    name: 'Nguyễn Thị Bảy', age: 74, sex: 'F', ward: WARDS[2], conditions: ['HTN', 'CKD'],
    sbpFrom: 168, sbpTo: 176,
    adherence: 48, missedVisits: 2, daysSinceVisit: 58, daysToNextVisit: 12,
    meds: ['Amlodipine 5 mg', 'Hydrochlorothiazide 12.5 mg'],
  },
  {
    name: 'Bùi Thị Nhung', age: 69, sex: 'F', ward: WARDS[5], conditions: ['HTN', 'T2DM'],
    sbpFrom: 134, sbpTo: 146, glucoseFrom: 8.0, glucoseTo: 9.4,
    adherence: 38, missedVisits: 2, daysSinceVisit: 66, daysToNextVisit: 18,
    meds: ['Enalapril 10 mg', 'Metformin 500 mg'],
  },
  {
    name: 'Hoàng Văn Sơn', age: 71, sex: 'M', ward: WARDS[4], conditions: ['HTN'],
    sbpFrom: 132, sbpTo: 138, spike: 54,
    adherence: 74, missedVisits: 0, daysSinceVisit: 21, daysToNextVisit: 47,
    meds: ['Losartan 50 mg'],
  },
  {
    name: 'Võ Thị Lan', age: 66, sex: 'F', ward: WARDS[6], conditions: ['T2DM', 'DYS'],
    sbpFrom: 126, sbpTo: 132, glucoseFrom: 7.2, glucoseTo: 9.9,
    adherence: 44, missedVisits: 1, daysSinceVisit: 70, daysToNextVisit: 20,
    meds: ['Metformin 500 mg', 'Atorvastatin 20 mg'],
  },
  {
    name: 'Dương Văn Phúc', age: 64, sex: 'M', ward: WARDS[7], conditions: ['HTN', 'DYS'],
    sbpFrom: 150, sbpTo: 162,
    adherence: 68, missedVisits: 1, daysSinceVisit: 61, daysToNextVisit: 40,
    meds: ['Amlodipine 5 mg', 'Atorvastatin 20 mg'],
  },
  {
    name: 'Đặng Quốc Cường', age: 54, sex: 'M', ward: WARDS[0], conditions: ['HTN'],
    sbpFrom: 130, sbpTo: 174,
    adherence: 82, missedVisits: 0, daysSinceVisit: 29, daysToNextVisit: 44,
    meds: ['Enalapril 10 mg'],
  },
  {
    name: 'Phan Ngọc Ánh', age: 51, sex: 'F', ward: WARDS[1], conditions: ['T2DM'],
    sbpFrom: 122, sbpTo: 128, glucoseFrom: 8.4, glucoseTo: 11.6,
    adherence: 62, missedVisits: 0, daysSinceVisit: 52, daysToNextVisit: 25,
    meds: ['Metformin 500 mg'],
  },
  {
    name: 'Ngô Văn Bình', age: 60, sex: 'M', ward: WARDS[3], conditions: ['HTN', 'DYS'],
    sbpFrom: 152, sbpTo: 164,
    adherence: 76, missedVisits: 0, daysSinceVisit: 132, daysToNextVisit: null,
    meds: ['Losartan 50 mg', 'Atorvastatin 20 mg'],
  },
  {
    name: 'Huỳnh Thị Thu', age: 77, sex: 'F', ward: WARDS[2], conditions: ['HTN', 'CKD'],
    sbpFrom: 146, sbpTo: 168,
    adherence: 86, missedVisits: 0, daysSinceVisit: 44, daysToNextVisit: 30,
    meds: ['Amlodipine 5 mg'],
  },
  // --- watchlist ---
  {
    name: 'Trịnh Văn Khanh', age: 61, sex: 'M', ward: WARDS[5], conditions: ['T2DM'],
    sbpFrom: 128, sbpTo: 132, glucoseFrom: 6.6, glucoseTo: 9.6,
    adherence: 77, missedVisits: 0, daysSinceVisit: 94, daysToNextVisit: 36,
    meds: ['Metformin 500 mg'],
  },
  {
    name: 'Hồ Văn Nam', age: 59, sex: 'M', ward: WARDS[6], conditions: ['HTN', 'T2DM'],
    sbpFrom: 134, sbpTo: 144, glucoseFrom: 6.8, glucoseTo: 7.6,
    adherence: 84, missedVisits: 1, daysSinceVisit: 55, daysToNextVisit: 28,
    meds: ['Amlodipine 5 mg', 'Metformin 500 mg'],
  },
  {
    name: 'Lý Thị Mai', age: 58, sex: 'F', ward: WARDS[4], conditions: ['HTN'],
    sbpFrom: 132, sbpTo: 152,
    adherence: 82, missedVisits: 1, daysSinceVisit: 38, daysToNextVisit: 35,
    meds: ['Losartan 50 mg'],
  },
  {
    name: 'Trần Thị Kim Anh', age: 70, sex: 'F', ward: WARDS[7], conditions: ['T2DM'],
    sbpFrom: 124, sbpTo: 130, glucoseFrom: 6.9, glucoseTo: 8.6,
    adherence: 76, missedVisits: 1, daysSinceVisit: 47, daysToNextVisit: 41,
    meds: ['Gliclazide 30 mg'],
  },
  {
    name: 'Đỗ Thị Yến', age: 55, sex: 'F', ward: WARDS[0], conditions: ['HTN'],
    sbpFrom: 130, sbpTo: 142,
    adherence: 58, missedVisits: 1, daysSinceVisit: 68, daysToNextVisit: 22,
    meds: ['Enalapril 10 mg'],
  },
  {
    name: 'Vũ Thị Trang', age: 63, sex: 'F', ward: WARDS[1], conditions: ['HTN'],
    sbpFrom: 136, sbpTo: 144,
    adherence: 80, missedVisits: 0, daysSinceVisit: 128, daysToNextVisit: null,
    meds: ['Amlodipine 5 mg'],
  },
]

const FILLER_COUNT = 1222

function fillerSpec(i: number): CaseSpec {
  const rnd = mulberry32(0x5eed + i * 2654435761)
  const sex: 'M' | 'F' = rnd() < 0.52 ? 'F' : 'M'
  const name = `${pick(rnd, FAMILY)} ${pick(rnd, sex === 'F' ? MIDDLE_F : MIDDLE_M)} ${pick(rnd, sex === 'F' ? GIVEN_F : GIVEN_M)}`
  const conditions: ConditionCode[] = []
  const r = rnd()
  if (r < 0.46) conditions.push('HTN')
  else if (r < 0.72) conditions.push('T2DM')
  else conditions.push('HTN', 'T2DM')
  if (rnd() < 0.18) conditions.push('DYS')
  if (rnd() < 0.05) conditions.push('CKD')

  const diabetic = conditions.includes('T2DM')
  const base = range(rnd, 112, 130)
  const drift = range(rnd, -4, 8)
  const meds = [
    ...(conditions.includes('HTN') ? [pick(rnd, MEDS_HTN)] : []),
    ...(diabetic ? [pick(rnd, MEDS_DM)] : []),
    ...(conditions.includes('DYS') ? MEDS_DYS : []),
  ]
  const gFrom = range(rnd, 5.1, 6.2)
  return {
    name,
    age: intRange(rnd, 42, 82),
    sex,
    ward: pick(rnd, WARDS),
    conditions,
    sbpFrom: base,
    // Kept under the 140 mmHg threshold: these are the patients already under control.
    sbpTo: Math.min(137, base + drift),
    glucoseFrom: diabetic ? gFrom : undefined,
    glucoseTo: diabetic ? Math.min(6.9, gFrom + range(rnd, -0.3, 0.7)) : undefined,
    adherence: intRange(rnd, 80, 100),
    missedVisits: 0,
    daysSinceVisit: intRange(rnd, 4, 86),
    daysToNextVisit: intRange(rnd, 6, 84),
    meds: meds.length ? meds : ['Amlodipine 5 mg'],
  }
}

function build(): Patient[] {
  const cases = CASES.map((c, i) => toPatient(c, i))
  const fillers: Patient[] = []
  for (let i = 0; i < FILLER_COUNT; i++) fillers.push(toPatient(fillerSpec(i), CASES.length + i))
  // Interleave so the flagged cases are genuinely buried in the registry view.
  const all = [...cases, ...fillers]
  const rnd = mulberry32(0xc0ffee)
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  return all
}

export const PATIENTS: Patient[] = build()
export const TOTAL_RECORDS = PATIENTS.length
