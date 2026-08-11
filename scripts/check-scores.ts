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
  const top = a.factors.slice(0, 3).map((f) => `${f.code}+${f.points}`).join(' ')
  console.log(
    `${String(a.score).padStart(3)} ${a.band.padEnd(9)} ${p.name.padEnd(20)} ${p.conditions.join('/').padEnd(10)} ${a.recommended.padEnd(17)} ${top}`,
  )
}
