import { NotFoundError } from '../errors.js'
import { isActive, markDeleted } from '../model/common.js'
import { buildWell } from '../model/well.js'
import { can, ensure } from '../policies/permissions.js'

const byName = (a, b) => a.name.localeCompare(b.name, 'es')

export class ListWellsUseCase {
  constructor({ wells }) { this.wells = wells }
  async execute(principal, companyId, { includeDeleted = false } = {}) {
    ensure(can.viewCompany(principal, companyId))
    const all = await this.wells.list(companyId)
    return (includeDeleted ? all : all.filter(isActive)).sort(byName)
  }
}

export class GetWellUseCase {
  constructor({ wells }) { this.wells = wells }
  async execute(principal, companyId, wellId) {
    ensure(can.viewCompany(principal, companyId))
    const well = await this.wells.get(companyId, wellId)
    if (!well || !isActive(well)) throw new NotFoundError('El pozo no existe o fue eliminado')
    return well
  }
}

export class SaveWellUseCase {
  constructor({ wells, clock, ids }) { Object.assign(this, { wells, clock, ids }) }
  async execute(principal, companyId, draft, wellId = null) {
    ensure(can.writeFieldData(principal, companyId), 'No tienes permiso para crear o editar pozos')
    let existing = null
    if (wellId) {
      existing = await this.wells.get(companyId, wellId)
      if (!existing || !isActive(existing)) throw new NotFoundError('El pozo no existe o fue eliminado')
    }
    const well = buildWell(draft, {
      id: this.ids.newId(),
      companyId,
      now: this.clock.now(),
      newId: () => this.ids.newId(),
      existing,
    })
    await this.wells.save(well)
    return well
  }
}

/** Soft delete: recordings and reports of the well are kept. Admin only (as in the app). */
export class DeleteWellUseCase {
  constructor({ wells, clock }) { Object.assign(this, { wells, clock }) }
  async execute(principal, companyId, wellId) {
    ensure(can.manageCompany(principal, companyId), 'Solo un administrador puede eliminar pozos')
    const well = await this.wells.get(companyId, wellId)
    if (!well) throw new NotFoundError('El pozo no existe')
    await this.wells.save(markDeleted(well, this.clock.now()))
  }
}
