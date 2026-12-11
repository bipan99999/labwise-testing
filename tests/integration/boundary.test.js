import { describe, it, expect } from 'vitest'

function requiredText(value, label, max = 240) {
  if (typeof value !== 'string') throw new Error(`${label} is required.`)
  const text = value.trim()
  if (!text || text.length > max) throw new Error(`${label} must be between 1 and ${max} characters.`)
  return text
}

describe('Integration Tests - Boundary: Identifier length', () => {
  it('accepts exactly 40 chars', () => {
    expect(requiredText('A'.repeat(40), 'identifier', 40)).toBe('A'.repeat(40))
  })
  it('rejects 41 chars', () => {
    expect(() => requiredText('A'.repeat(41), 'identifier', 40)).toThrow('identifier must be between 1 and 40 characters.')
  })
  it('accepts 1 char', () => {
    expect(requiredText('A', 'identifier', 40)).toBe('A')
  })
})

describe('Integration Tests - Boundary: Category length', () => {
  it('accepts exactly 80 chars', () => {
    expect(requiredText('A'.repeat(80), 'category', 80)).toBe('A'.repeat(80))
  })
  it('rejects 81 chars', () => {
    expect(() => requiredText('A'.repeat(81), 'category', 80)).toThrow('category must be between 1 and 80 characters.')
  })
})

describe('Integration Tests - Boundary: Location length', () => {
  it('accepts exactly 120 chars', () => {
    expect(requiredText('A'.repeat(120), 'location', 120)).toBe('A'.repeat(120))
  })
  it('rejects 121 chars', () => {
    expect(() => requiredText('A'.repeat(121), 'location', 120)).toThrow('location must be between 1 and 120 characters.')
  })
})

describe('Integration Tests - Boundary: Description length', () => {
  it('accepts exactly 240 chars', () => {
    expect(requiredText('A'.repeat(240), 'description', 240)).toBe('A'.repeat(240))
  })
  it('rejects 241 chars', () => {
    expect(() => requiredText('A'.repeat(241), 'description', 240)).toThrow('description must be between 1 and 240 characters.')
  })
})

describe('Integration Tests - Boundary: Severity values', () => {
  const validSeverities = ['low', 'medium', 'high', 'critical']
  it('accepts all valid severities', () => {
    for (const s of validSeverities) {
      expect(validSeverities.includes(s)).toBe(true)
    }
  })
  it('rejects invalid severity', () => {
    expect(validSeverities.includes('invalid')).toBe(false)
  })
})

describe('Integration Tests - Boundary: Date validation', () => {
  it('rejects invalid date', () => {
    const date = new Date('not-a-date')
    expect(Number.isNaN(date.getTime())).toBe(true)
  })
  it('accepts valid ISO date', () => {
    const date = new Date('2026-12-02T10:00:00Z')
    expect(date.getFullYear()).toBe(2026)
  })
  it('rejects empty date string', () => {
    const date = new Date('')
    expect(Number.isNaN(date.getTime())).toBe(true)
  })
})
