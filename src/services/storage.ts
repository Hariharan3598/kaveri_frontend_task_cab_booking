import { STORAGE_SCHEMA_VERSION } from '../constants/app'

/**
 * Safe localStorage access.
 *
 * localStorage throws in more situations than people expect: disabled cookies,
 * Safari private browsing, and exceeding the quota. Every access here is
 * guarded, so storage being unavailable degrades the app to in-memory-only
 * rather than crashing it.
 *
 * Persisted values are wrapped in a versioned envelope. If the schema version
 * changes, old data is discarded instead of being read as the wrong shape.
 */

interface StorageEnvelope<T> {
  readonly version: number
  readonly data: T
}

/** True when localStorage is present and writable in this environment. */
const isStorageAvailable = (): boolean => {
  try {
    const probeKey = '__storage_probe__'
    window.localStorage.setItem(probeKey, probeKey)
    window.localStorage.removeItem(probeKey)
    return true
  } catch {
    return false
  }
}

/**
 * Reads a persisted value.
 *
 * Returns `null` — never throws — when storage is unavailable, the key is
 * absent, the JSON is corrupt, or the stored schema version does not match.
 * A corrupt entry is removed so it cannot fail on every subsequent read.
 */
export const readFromStorage = <T>(key: string): T | null => {
  if (!isStorageAvailable()) {
    return null
  }

  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) {
      return null
    }

    const envelope = JSON.parse(raw) as StorageEnvelope<T> | null

    if (envelope?.version !== STORAGE_SCHEMA_VERSION) {
      window.localStorage.removeItem(key)
      return null
    }

    return envelope.data ?? null
  } catch {
    // Corrupt entry: drop it so it does not poison every future read.
    try {
      window.localStorage.removeItem(key)
    } catch {
      // Storage became unavailable mid-call; nothing further we can do.
    }
    return null
  }
}

/**
 * Persists a value.
 *
 * Returns `false` instead of throwing when storage is unavailable or the quota
 * is exceeded, so a failed write never breaks the booking flow — the trip still
 * exists in memory for the rest of the session.
 */
export const writeToStorage = <T>(key: string, data: T): boolean => {
  if (!isStorageAvailable()) {
    return false
  }

  try {
    const envelope: StorageEnvelope<T> = {
      version: STORAGE_SCHEMA_VERSION,
      data,
    }
    window.localStorage.setItem(key, JSON.stringify(envelope))
    return true
  } catch {
    return false
  }
}

/** Removes a persisted value. Silently succeeds when storage is unavailable. */
export const removeFromStorage = (key: string): void => {
  if (!isStorageAvailable()) {
    return
  }

  try {
    window.localStorage.removeItem(key)
  } catch {
    // Nothing to do: the value is already effectively unreadable.
  }
}
