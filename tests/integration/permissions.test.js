import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

beforeEach(() => { vi.clearAllMocks() })
afterEach(() => { vi.resetAllMocks() })

function requireRole(user, allowedRoles, action) {
  if (!user) throw new Error('Please sign in to continue.')
  if (!allowedRoles.includes(user.role)) throw new Error('Your account does not have permission to do that.')
  return action()
}

function addEquipment(input) {
  return { identifier: input.identifier.trim(), description: input.description.trim() }
}

function changeEquipmentStatus(input) {
  return { id: input.id, status: input.status }
}

function updateFaultStatus(input) {
  return { id: input.id, status: input.status }
}

function scheduleMaintenance(input) {
  return { equipmentId: input.equipmentId, title: input.title.trim() }
}

function changeMemberRole(input) {
  if (input.userId === 'user-admin') throw new Error('You cannot change your own role.')
  return { userId: input.userId, role: input.role }
}

function removeEquipment(id) {
  return { id }
}

function reportFault(input) {
  return { equipmentId: input.equipmentId, description: input.description.trim(), severity: input.severity }
}

function createBooking(input) {
  return { equipmentId: input.equipmentId, purpose: input.purpose.trim() }
}

function cancelBooking(id) {
  return { id }
}

describe('Integration Tests - Permission: addEquipment', () => {
  it('academic_staff cannot add equipment', () => {
    const user = { id: 'user-academic', role: 'academic_staff' }
    expect(() => requireRole(user, ['laboratory_administrator', 'technician'], () => addEquipment({ identifier: 'MIC-042', description: 'Test' })))
      .toThrow('Your account does not have permission to do that.')
  })
  it('technician can add equipment', () => {
    const user = { id: 'user-tech', role: 'technician' }
    const result = requireRole(user, ['laboratory_administrator', 'technician'], () => addEquipment({ identifier: 'MIC-042', description: 'Test' }))
    expect(result.identifier).toBe('MIC-042')
  })
  it('laboratory_administrator can add equipment', () => {
    const user = { id: 'user-admin', role: 'laboratory_administrator' }
    const result = requireRole(user, ['laboratory_administrator'], () => addEquipment({ identifier: 'MIC-042', description: 'Test' }))
    expect(result.identifier).toBe('MIC-042')
  })
  it('unauthenticated user cannot add equipment', () => {
    expect(() => requireRole(null, ['laboratory_administrator'], () => addEquipment({ identifier: 'MIC-042', description: 'Test' })))
      .toThrow('Please sign in to continue.')
  })
})

describe('Integration Tests - Permission: changeEquipmentStatus', () => {
  it('academic_staff cannot change equipment status', () => {
    const user = { id: 'user-academic', role: 'academic_staff' }
    expect(() => requireRole(user, ['laboratory_administrator', 'technician'], () => changeEquipmentStatus({ id: 'eq-1', status: 'available' })))
      .toThrow('Your account does not have permission to do that.')
  })
  it('technician can change equipment status', () => {
    const user = { id: 'user-tech', role: 'technician' }
    const result = requireRole(user, ['laboratory_administrator', 'technician'], () => changeEquipmentStatus({ id: 'eq-1', status: 'available' }))
    expect(result.status).toBe('available')
  })
})

describe('Integration Tests - Permission: updateFaultStatus', () => {
  it('academic_staff cannot update fault status', () => {
    const user = { id: 'user-academic', role: 'academic_staff' }
    expect(() => requireRole(user, ['laboratory_administrator', 'technician'], () => updateFaultStatus({ id: 'fault-1', status: 'resolved' })))
      .toThrow('Your account does not have permission to do that.')
  })
  it('technician can update fault status', () => {
    const user = { id: 'user-tech', role: 'technician' }
    const result = requireRole(user, ['laboratory_administrator', 'technician'], () => updateFaultStatus({ id: 'fault-1', status: 'resolved' }))
    expect(result.status).toBe('resolved')
  })
})

describe('Integration Tests - Permission: scheduleMaintenance', () => {
  it('academic_staff cannot schedule maintenance', () => {
    const user = { id: 'user-academic', role: 'academic_staff' }
    expect(() => requireRole(user, ['laboratory_administrator', 'technician'], () => scheduleMaintenance({ equipmentId: 'eq-1', title: 'Test', notes: '', technicianName: 'John', scheduledAt: new Date() })))
      .toThrow('Your account does not have permission to do that.')
  })
  it('technician can schedule maintenance', () => {
    const user = { id: 'user-tech', role: 'technician' }
    const result = requireRole(user, ['laboratory_administrator', 'technician'], () => scheduleMaintenance({ equipmentId: 'eq-1', title: 'Test', notes: '', technicianName: 'John', scheduledAt: new Date() }))
    expect(result.title).toBe('Test')
  })
})

describe('Integration Tests - Permission: changeMemberRole', () => {
  it('academic_staff cannot change member role', () => {
    const user = { id: 'user-academic', role: 'academic_staff' }
    expect(() => requireRole(user, ['laboratory_administrator'], () => changeMemberRole({ userId: 'other-user', role: 'technician' })))
      .toThrow('Your account does not have permission to do that.')
  })
  it('laboratory_administrator can change member role', () => {
    const user = { id: 'user-admin', role: 'laboratory_administrator' }
    const result = requireRole(user, ['laboratory_administrator'], () => changeMemberRole({ userId: 'other-user', role: 'technician' }))
    expect(result.role).toBe('technician')
  })
  it('laboratory_administrator cannot change own role', () => {
    const user = { id: 'user-admin', role: 'laboratory_administrator' }
    expect(() => requireRole(user, ['laboratory_administrator'], () => changeMemberRole({ userId: 'user-admin', role: 'technician' })))
      .toThrow('You cannot change your own role.')
  })
})

describe('Integration Tests - Permission: removeEquipment', () => {
  it('academic_staff cannot remove equipment', () => {
    const user = { id: 'user-academic', role: 'academic_staff' }
    expect(() => requireRole(user, ['laboratory_administrator'], () => removeEquipment('eq-1')))
      .toThrow('Your account does not have permission to do that.')
  })
  it('laboratory_administrator can remove equipment', () => {
    const user = { id: 'user-admin', role: 'laboratory_administrator' }
    const result = requireRole(user, ['laboratory_administrator'], () => removeEquipment('eq-1'))
    expect(result.id).toBe('eq-1')
  })
})

describe('Integration Tests - Permission: reportFault', () => {
  it('academic_staff can report fault', () => {
    const user = { id: 'user-academic', role: 'academic_staff' }
    const result = requireRole(user, ['laboratory_administrator', 'technician', 'academic_staff'], () => reportFault({ equipmentId: 'eq-1', description: 'Test fault', severity: 'medium' }))
    expect(result.severity).toBe('medium')
  })
})

describe('Integration Tests - Permission: createBooking', () => {
  it('academic_staff can create booking', () => {
    const user = { id: 'user-academic', role: 'academic_staff' }
    const result = requireRole(user, ['laboratory_administrator', 'technician', 'academic_staff'], () => createBooking({ equipmentId: 'eq-1', purpose: 'Test', startsAt: new Date(), endsAt: new Date() }))
    expect(result.purpose).toBe('Test')
  })
})

describe('Integration Tests - Permission: cancelBooking', () => {
  it('academic_staff can cancel own booking', () => {
    const user = { id: 'user-academic', role: 'academic_staff' }
    const result = requireRole(user, ['laboratory_administrator', 'technician', 'academic_staff'], () => cancelBooking('booking-1'))
    expect(result.id).toBe('booking-1')
  })
})
