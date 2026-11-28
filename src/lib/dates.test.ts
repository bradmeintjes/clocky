import { describe, expect, it } from 'vitest'
import { longDate } from './dates'

describe('longDate', () => {
  const now = new Date(2026, 10, 28).getTime()
  it('puts the day before the month, without commas', () => {
    expect(longDate('2026-11-25', now)).toBe('Wed 25 Nov')
  })
  it('adds the year for other years', () => {
    expect(longDate('2025-01-03', now)).toBe('Fri 3 Jan 2025')
  })
})
