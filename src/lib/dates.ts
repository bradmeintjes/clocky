import { addDaysToKey, dateKey } from './zone'
import { localZone } from './zone'

/** Dates read day before month everywhere ("Wed 25 Nov"), whatever the device's language. */
export const DATE_LOCALE = 'en-GB'

/** "Wed 25 Nov" for a YYYY-MM-DD key, with the year added when it isn't this year. */
export function longDate(key: string, now = Date.now()): string {
  const [y, m, d] = key.split('-').map(Number)
  const parts = new Intl.DateTimeFormat(DATE_LOCALE, { weekday: 'short', day: 'numeric', month: 'short' }).formatToParts(
    new Date(y, m - 1, d),
  )
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  const out = `${get('weekday')} ${get('day')} ${get('month')}`
  return y === new Date(now).getFullYear() ? out : `${out} ${y}`
}

/** "Today", "Yesterday" or "Mon 24 Nov" for a YYYY-MM-DD key. */
export function dayLabel(key: string, now = Date.now()): string {
  const today = dateKey(now, localZone())
  if (key === today) return 'Today'
  if (key === addDaysToKey(today, -1)) return 'Yesterday'
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const sameYear = y === new Date(now).getFullYear()
  return date.toLocaleDateString(DATE_LOCALE, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}
