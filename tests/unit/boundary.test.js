import { describe, it, expect } from 'vitest'

function requiredText(value, label, max = 240) {
  if (typeof value !== 'string') throw new Error(`${label} is required.`)
  const text = value.trim()
  if (!text || text.length > max) throw new Error(`${label} must be between 1 and ${max} characters.`)
  return text
}

describe('Unit Tests - Boundary values', () => {
  it('identifier accepts exactly 40 chars', () => {
    expect(requiredText('A'.repeat(40), 'identifier', 40)).toBe('A'.repeat(40))
  })
  it('identifier rejects 41 chars', () => {
    expect(() => requiredText('A'.repeat(41), 'identifier', 40)).toThrow('identifier must be between 1 and 40 characters.')
  })
  it('category accepts exactly 80 chars', () => {
    expect(requiredText('A'.repeat(80), 'category', 80)).toBe('A'.repeat(80))
  })
  it('category rejects 81 chars', () => {
    expect(() => requiredText('A'.repeat(81), 'category', 80)).toThrow('category must be between 1 and 80 characters.')
  })
  it('location accepts exactly 120 chars', () => {
    expect(requiredText('A'.repeat(120), 'location', 120)).toBe('A'.repeat(120))
  })
  it('location rejects 121 chars', () => {
    expect(() => requiredText('A'.repeat(121), 'location', 120)).toThrow('location must be between 1 and 120 characters.')
  })
  it('description accepts exactly 240 chars', () => {
    expect(requiredText('A'.repeat(240), 'description', 240)).toBe('A'.repeat(240))
  })
  it('description rejects 241 chars', () => {
    expect(() => requiredText('A'.repeat(241), 'description', 240)).toThrow('description must be between 1 and 240 characters.')
  })
})
