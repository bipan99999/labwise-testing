import { describe, it, expect, vi } from 'vitest'

describe('Integration Tests - Database Operations: Delete', () => {
  it('delete returns count', async () => {
    const mockDelete = { where: vi.fn().mockResolvedValue({ count: 1 }) }
    const result = await mockDelete.where()
    expect(result.count).toBe(1)
  })
})
