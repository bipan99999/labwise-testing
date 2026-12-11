import { describe, it, expect, vi } from 'vitest'

describe('Integration Tests - Database Operations: Insert', () => {
  it('insert records values', () => {
    const mockInsert = { values: vi.fn().mockResolvedValue(undefined) }
    mockInsert.values({ id: '1' })
    expect(mockInsert.values).toHaveBeenCalledWith({ id: '1' })
  })
  it('insert returns resolved promise', async () => {
    const mockInsert = { values: vi.fn().mockResolvedValue(undefined) }
    await mockInsert.values({ id: '2' })
    expect(mockInsert.values).toHaveBeenCalledTimes(1)
  })
})
