/** "Trần Văn Hải" -> "Trần V. H." — keeps the family name, initials the rest. */
export function maskName(name: string, masked: boolean): string {
  if (!masked) return name
  const parts = name.trim().split(/\s+/)
  if (parts.length < 2) return parts[0] ?? name
  return [parts[0], ...parts.slice(1).map((p) => `${[...p][0]}.`)].join(' ')
}
