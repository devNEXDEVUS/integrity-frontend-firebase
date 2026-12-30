import { NotFoundError } from '../errors.js'
import { markDeleted, markRestored } from '../model/common.js'
import { buildCompany } from '../model/company.js'
import { can, ensure } from '../policies/permissions.js'

const byName = (a, b) => a.name.localeCompare(b.name, 'es')

export class ListCompaniesUseCase {
  constructor({ companies }) { this.companies = companies }
  async execute(principal) {
    ensure(can.manageCompanies(principal), 'Solo el superadministrador puede ver todas las empresas')
    return (await this.companies.list()).sort(byName)
  }
}

export class GetCompanyUseCase {
  constructor({ companies }) { this.companies = companies }
  async execute(principal, companyId) {
    ensure(can.viewCompany(principal, companyId))
    const company = await this.companies.get(companyId)
    if (!company) throw new NotFoundError('La empresa no existe')
    return company
  }
}

/** Create (super admin) or edit (super admin / company admin) a company. */
export class SaveCompanyUseCase {
  constructor({ companies, clock, ids }) { Object.assign(this, { companies, clock, ids }) }
  async execute(principal, draft, companyId = null) {
    let existing = null
    if (companyId) {
      ensure(can.manageCompany(principal, companyId))
      existing = await this.companies.get(companyId)
      if (!existing) throw new NotFoundError('La empresa no existe')
    } else {
      ensure(can.manageCompanies(principal), 'Solo el superadministrador puede crear empresas')
    }
    const company = buildCompany(draft, { id: this.ids.newId(), now: this.clock.now(), existing })
    await this.companies.save(company)
    return company
  }
}

/** Deactivate (tombstone) or reactivate a company. Its users keep their accounts. */
export class SetCompanyActiveUseCase {
  constructor({ companies, clock }) { Object.assign(this, { companies, clock }) }
  async execute(principal, companyId, active) {
    ensure(can.manageCompanies(principal), 'Solo el superadministrador puede desactivar empresas')
    const company = await this.companies.get(companyId)
    if (!company) throw new NotFoundError('La empresa no existe')
    const now = this.clock.now()
    const updated = active ? markRestored(company, now) : markDeleted(company, now)
    await this.companies.save(updated)
    return updated
  }
}
