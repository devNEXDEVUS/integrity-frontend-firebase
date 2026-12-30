/** Clock and id generator adapters (browser). */
export const systemClock = Object.freeze({ now: () => Date.now() })

/** crypto.randomUUID needs a secure context (https or localhost), which the panel always is. */
export const uuidGenerator = Object.freeze({ newId: () => crypto.randomUUID() })
