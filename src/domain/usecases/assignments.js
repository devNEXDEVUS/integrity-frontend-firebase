import { DomainError } from '../errors.js'
import { buildAssignment } from '../model/assignment.js'
import { isActive, markDeleted } from '../model/common.js'
import { Role } from '../model/enums.js'
import { can, ensure } from '../policies/permissions.js'

/** Operators only see (in the app) the wells assigned to them. */
export class ListAssignmentsUseCase {
  constructor({ assignments }) { this.assignments = assignments }
  async execute(principal, companyId) {
    ensure(can.viewCompany(principal, companyId))
    return (await this.assignments.list(companyId)).filter(isActive)
  }
}

export class SetAssignmentUseCase {
  constructor({ assignments, users, clock, ids }) { Object.assign(this, { assignments, users, clock, ids }) }
  async execute(principal, companyId, { wellId, userId, assigned }) {
    ensure(can.manageCompany(principal, companyId), 'Solo un administrador puede asignar pozos')
    const user = await this.users.get(companyId, userId)
    if (!user || !isActive(user) || user.role !== Role.OPERATOR) {
      throw new DomainError('Solo se pueden asignar pozos a operadores activos')
    }
    const current = (await this.assignments.list(companyId)).filter(
      (a) => isActive(a) && a.wellId === wellId && a.userId === userId,
    )
    const now = this.clock.now()
    if (assigned && current.length === 0) {
      await this.assignments.save(buildAssignment({ id: this.ids.newId(), companyId, wellId, userId, now }))
    } else if (!assigned) {
      for (const a of current) await this.assignments.save(markDeleted(a, now))
    }
  }
}
