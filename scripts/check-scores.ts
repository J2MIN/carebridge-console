// Sanity check for the triage engine: run with
//   node --experimental-strip-types scripts/check-scores.ts
// Confirms the authored cases land in their intended bands and that the
// generated registry stays quiet (no false positives in the filler population).
import { PATIENTS, TOTAL_RECORDS } from '../src/data/generate.ts'
import { assess } from '../src/engine/risk.ts'

const scored = PATIENTS.map((p) => ({ p, a: assess(p) })).sort((x, y) => y.a.score - x.a.score)

const priority = scored.filter((s) => s.a.score >= 40)
const watch = scored.filter((s) => s.a.score >= 28 && s.a.score < 40)

console.log(`records: ${TOTAL_RECORDS}`)
console.log(`flagged (>=28): ${priority.length + watch.length}   priority (>=40): ${priority.length}   watch: ${watch.length}`)
console.log('')
for (const { p, a } of scored.slice(0, 22)) {
  const proj = a.projection
    ? `→${a.projection.sbp ?? '-'}mmHg/${a.projection.glucose ?? '-'}mmol`.padEnd(20)
    : ''.padEnd(20)
  console.log(
    `${String(a.score).padStart(3)} ${a.band.padEnd(9)} drop ${String(a.dropoutRisk).padStart(3)}% ${p.name.padEnd(20)} ${proj} ${a.recommended}`,
  )
}

// The dropout heuristic must separate the flagged cases from the controlled
// population, otherwise the number is decoration.
const dropouts = scored.map((s) => s.a.dropoutRisk)
const flaggedDrop = scored.filter((s) => s.a.score >= 28).map((s) => s.a.dropoutRisk)
const quietDrop = scored.filter((s) => s.a.score < 28).map((s) => s.a.dropoutRisk)
const avg = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length)
console.log('')
console.log(
  `dropout risk — all avg ${avg(dropouts)}% | flagged avg ${avg(flaggedDrop)}% (max ${Math.max(...flaggedDrop)}) | controlled avg ${avg(quietDrop)}% (max ${Math.max(...quietDrop)})`,
)
console.log(`projections attached: ${scored.filter((s) => s.a.projection).length}`)
