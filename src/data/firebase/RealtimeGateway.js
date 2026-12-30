import { get, ref, update } from 'firebase/database'
import { isPermissionDenied, mapDatabaseError } from './errors.js'

/** Thin wrapper over the RTDB SDK: one place for reads, atomic multi-path writes and errors. */
export class RealtimeGateway {
  constructor(db) {
    this.db = db
  }

  async read(path) {
    try {
      const snap = await get(ref(this.db, path))
      return snap.exists() ? snap.val() : null
    } catch (e) {
      throw mapDatabaseError(e)
    }
  }

  /** For "does this exist for me?" lookups where a denied read simply means "no". */
  async readOrNull(path) {
    try {
      const snap = await get(ref(this.db, path))
      return snap.exists() ? snap.val() : null
    } catch (e) {
      if (isPermissionDenied(e)) return null
      throw mapDatabaseError(e)
    }
  }

  /** Atomic multi-path update: all paths are written or none. */
  async writeAtomic(updates) {
    try {
      await update(ref(this.db), updates)
    } catch (e) {
      throw mapDatabaseError(e)
    }
  }
}
