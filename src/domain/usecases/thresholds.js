import { DomainError, NotFoundError } from '../errors.js'
import { isActive, markDeleted } from '../model/common.js'
import { buildThreshold, thresholdScopeKey } from '../model/threshold.js'
import { can, ensure } from '../policies/permissions.js'

export class ListThresholdsUseCase {
  constructor({ thresholds }) { this.thresholds = thresholds }
  async execute(principal, companyId) {
    ensure(can.viewCompany(principal, companyId))
    return (await this.thresholds.list(companyId)).filter(isActive)
  }
}

/** One active rule per scope (company default / well / well+point). */
export class SaveThresholdUseCase {
  constructor({ thresholds, clock, ids }) { Object.assign(this, { thresholds, clock, ids }) }
  async execute(principal, companyId, draft, thresholdId = null) {
    ensure(can.manageCompany(principal, companyId), 'Solo un administrador puede configurar umbrales')
    const all = await this.thresholds.list(companyId)
    let existing = null
    if (thresholdId) {
      existing = all.find((t) => t.id === thresholdId && isActive(t))
      if (!existing) throw new NotFoundError('El umbral no existe')
    }
    const threshold = buildThreshold(draft, { id: this.ids.newId(), companyId, now: this.clock.now(), existing })
    const clash = all.some(
      (t) => isActive(t) && t.id !== threshold.id && thresholdScopeKey(t) === thresholdScopeKey(threshold),
    )
    if (clash) throw new DomainError('Ya existe un umbral para ese alcance. Edita el existente.')
    await this.thresholds.save(threshold)
    return threshold
  }
}

export class DeleteThresholdUseCase {
  constructor({ thresholds, clock }) { Object.assign(this, { thresholds, clock }) }
  async execute(principal, companyId, thresholdId) {
    ensure(can.manageCompany(principal, companyId), 'Solo un administrador puede eliminar umbrales')
    const existing = (await this.thresholds.list(companyId)).find((t) => t.id === thresholdId)
    if (!existing) throw new NotFoundError('El umbral no existe')
    await this.thresholds.save(markDeleted(existing, this.clock.now()))
  }
}
