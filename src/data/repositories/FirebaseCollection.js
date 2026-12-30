/**
 * Generic company-partitioned collection: /{collection}/{companyId}/{id}.
 * Repositories compose it (composition over inheritance) and expose only what their port needs.
 */
export class FirebaseCollection {
  constructor(gateway, collection, mapper) {
    this.gateway = gateway
    this.collection = collection
    this.mapper = mapper
  }

  path(companyId, id) {
    return id ? `${this.collection}/${companyId}/${id}` : `${this.collection}/${companyId}`
  }

  async list(companyId) {
    const raw = (await this.gateway.read(this.path(companyId))) ?? {}
    return Object.entries(raw)
      .filter(([, v]) => v && typeof v === 'object')
      .map(([id, v]) => this.mapper.fromRemote(v, id))
  }

  async get(companyId, id) {
    const raw = await this.gateway.read(this.path(companyId, id))
    return raw ? this.mapper.fromRemote(raw, id) : null
  }

  /** Remote shape for the entity (used to compose atomic multi-path writes). */
  entry(entity) {
    return [this.path(entity.companyId, entity.id), this.mapper.toRemote(entity)]
  }

  async save(entity) {
    const [path, value] = this.entry(entity)
    await this.gateway.writeAtomic({ [path]: value })
  }
}
