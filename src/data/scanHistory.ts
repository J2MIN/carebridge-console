export interface ScanNight {
  /** 0 = tonight, 6 = six nights ago. */
  daysAgo: number
  label: string
  flagged: number
}

// Fixed counts for the previous six nights so the trend is identical on every
// machine; tonight's bar is whatever the engine actually flagged.
const PREVIOUS = [15, 20, 16, 21, 17, 19]

export function scanHistory(tonightFlagged: number, locale: string): ScanNight[] {
  const out: ScanNight[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    out.push({
      daysAgo: i,
      label: d.toLocaleDateString(locale, { weekday: 'short' }),
      flagged: i === 0 ? tonightFlagged : PREVIOUS[6 - i],
    })
  }
  return out
}
