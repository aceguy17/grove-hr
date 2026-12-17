// Small date, money and id helpers shared by the whole demo.

export const DAY = 86_400_000

const base = () => {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  return d
}

export const iso = (d: Date) =>
  [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-')

/** ISO date `n` days from today (negative for the past). */
export const day = (n = 0) => {
  const d = base()
  d.setDate(d.getDate() + n)
  return iso(d)
}

export const today = () => day(0)

export const addDays = (date: string, n: number) => {
  const d = new Date(date + 'T12:00')
  d.setDate(d.getDate() + n)
  return iso(d)
}

export const daysBetween = (a: string, b: string) =>
  Math.round((new Date(b + 'T12:00').getTime() - new Date(a + 'T12:00').getTime()) / DAY)

/** Monday of the week containing `date`. */
export const weekStart = (date: string) => {
  const d = new Date(date + 'T12:00')
  const dow = (d.getDay() + 6) % 7
  return addDays(date, -dow)
}

export const fmt = (date?: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
  date ? new Date(date + 'T12:00').toLocaleDateString('en-AU', opts) : '—'

export const fmtLong = (date?: string) => fmt(date, { day: 'numeric', month: 'short', year: 'numeric' })

export const weekday = (date: string) => new Date(date + 'T12:00').getDay() // 0 Sunday

export const stamp = () => new Date().toISOString()

export const fmtStamp = (s: string) =>
  new Date(s).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

export const money = (n: number, digits = 0) =>
  n.toLocaleString('en-AU', { style: 'currency', currency: 'AUD', minimumFractionDigits: digits, maximumFractionDigits: digits })

export const pct = (n: number, digits = 0) => `${(n * 100).toFixed(digits)}%`

export const toMinutes = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}

/** Hours between two HH:MM times, wrapping past midnight. */
export const spanHours = (start: string, end: string) => {
  let m = toMinutes(end) - toMinutes(start)
  if (m <= 0) m += 24 * 60
  return m / 60
}

let counter = 0
export const uid = (prefix = 'id') => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`

export const initials = (name: string) =>
  name
    .split(' ')
    .map((x) => x[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

export const groupCount = <T,>(xs: T[], key: (x: T) => string) => {
  const out: Record<string, number> = {}
  for (const x of xs) out[key(x)] = (out[key(x)] ?? 0) + 1
  return out
}

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

export const downloadText = (name: string, text: string, type = 'text/plain') => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** CSV cell that cannot be interpreted as a spreadsheet formula. */
export const csvCell = (v: unknown) => {
  const t = String(v ?? '')
  return '"' + (/^[=+@-]/.test(t) ? "'" : '') + t.replaceAll('"', '""') + '"'
}

export const toCsv = (rows: unknown[][]) => rows.map((r) => r.map(csvCell).join(',')).join('\r\n')
