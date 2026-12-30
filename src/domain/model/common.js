/** Helpers shared by entities (all entities are plain frozen objects). */

export const isActive = (entity) => !entity?.deletedAt

/** Soft delete (tombstone) — the mobile app applies it on its next pull. */
export const markDeleted = (entity, now) => Object.freeze({ ...entity, deletedAt: now, updatedAt: now })

export const markRestored = (entity, now) => Object.freeze({ ...entity, deletedAt: null, updatedAt: now })

/**
 * The firmware sends Unix SECONDS; other timestamps are milliseconds.
 * Anything below year ~2001 in ms (1e12) is treated as seconds.
 */
export const toEpochMs = (t) => {
  const n = Number(t)
  if (!Number.isFinite(n) || n <= 0) return null
  return n < 1e12 ? n * 1000 : n
}
