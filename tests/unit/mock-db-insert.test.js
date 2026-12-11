import { describe, it, expect, vi } from 'vitest'

describe('Unit Tests - Mock database insert', () => {
  it('mock insert records values', () => {
    const mockInsert = { values: vi.fn().mockResolvedValue(undefined) }
    mockInsert.values({ id: '1' })
    expect(mockInsert.values).toHaveBeenCalled()
  })
})
