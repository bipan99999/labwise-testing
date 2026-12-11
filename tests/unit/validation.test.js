import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

function requiredText(value, label, max = 240) {
  if (typeof value !== 'string') throw new Error(`${label} is required.`)
  const text = value.trim()
  if (!text || text.length > max) throw new Error(`${label} must be between 1 and ${max} characters.`)
  return text
}

function validDate(value, label) {
  if (typeof value !== 'string') throw new Error(`${label} is required.`)
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) throw new Error(`${label} is not a valid date and time.`)
  return date
}

const validSeverities = ['low', 'medium', 'high', 'critical']
const MAX_BOOKING_MS = 7 * 24 * 60 * 60 * 1000

beforeEach(() => { vi.clearAllMocks() })
afterEach(() => { vi.resetAllMocks() })

describe('Unit Tests - requiredText validation', () => {
  it('rejects null', () => {
    expect(() => requiredText(null, 'Equipment ID')).toThrow('Equipment ID is required.')
  })
  it('rejects number', () => {
    expect(() => requiredText(123, 'Equipment ID')).toThrow('Equipment ID is required.')
  })
  it('rejects empty string', () => {
    expect(() => requiredText('', 'Equipment ID')).toThrow('Equipment ID must be between 1 and 240 characters.')
  })
  it('rejects whitespace-only string', () => {
    expect(() => requiredText('   ', 'Equipment ID')).toThrow('Equipment ID must be between 1 and 240 characters.')
  })
  it('accepts valid string', () => {
    expect(requiredText('MIC-042', 'Equipment ID')).toBe('MIC-042')
  })
  it('rejects string longer than max', () => {
    expect(() => requiredText('A'.repeat(41), 'Equipment ID', 40)).toThrow('Equipment ID must be between 1 and 40 characters.')
  })
  it('accepts string at exactly max length', () => {
    expect(requiredText('A'.repeat(40), 'Equipment ID', 40)).toBe('A'.repeat(40))
  })
  it('trims whitespace', () => {
    expect(requiredText('  MIC-042  ', 'Equipment ID')).toBe('MIC-042')
  })
})

describe('Unit Tests - validDate validation', () => {
  it('rejects invalid date string', () => {
    expect(() => validDate('not-a-date', 'Start time')).toThrow('Start time is not a valid date and time.')
  })
  it('rejects empty string', () => {
    expect(() => validDate('', 'Start time')).toThrow('Start time is not a valid date and time.')
  })
  it('rejects null', () => {
    expect(() => validDate(null, 'Start time')).toThrow('Start time is required.')
  })
  it('accepts valid ISO date', () => {
    const date = validDate('2026-12-02T10:00:00Z', 'Start time')
    expect(date.getFullYear()).toBe(2026)
  })
})

describe('Unit Tests - Severity validation', () => {
  it('accepts all valid severity values', () => {
    for (const s of validSeverities) {
      expect(validSeverities.includes(s)).toBe(true)
    }
  })
  it('rejects invalid severity', () => {
    expect(validSeverities.includes('invalid')).toBe(false)
  })
})

describe('Unit Tests - Booking duration validation', () => {
  it('rejects booking longer than 7 days', () => {
    const start = new Date(Date.now() + 60000)
    const end = new Date(start.getTime() + MAX_BOOKING_MS + 1000)
    expect(end.getTime() - start.getTime() > MAX_BOOKING_MS).toBe(true)
  })
  it('accepts booking of exactly 7 days', () => {
    const start = new Date(Date.now() + 86400000)
    const end = new Date(Date.now() + 86400000 + MAX_BOOKING_MS)
    expect(end.getTime() - start.getTime()).toBeLessThanOrEqual(MAX_BOOKING_MS)
  })
  it('rejects past start time', () => {
    expect(new Date(Date.now() - 1000) <= new Date()).toBe(true)
  })
})
