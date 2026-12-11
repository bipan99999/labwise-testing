import { describe, it, expect } from 'vitest'

describe('Unit Tests - minimal', () => {
  it('test 1', () => {
    expect(1 + 1).toBe(2)
  })
  it('test 2', () => {
    expect('hello'.length).toBe(5)
  })
})
