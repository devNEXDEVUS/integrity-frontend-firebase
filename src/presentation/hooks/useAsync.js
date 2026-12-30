import { useCallback, useEffect, useState } from 'react'

/**
 * Loads data with a use case: `const { data, error, loading, reload } = useAsync(() => uc.x.execute(...), [deps])`.
 * `deps` must be primitives (ids, flags). Keeps the previous data while reloading.
 */
export function useAsync(load, deps) {
  const [version, setVersion] = useState(0)
  const key = JSON.stringify([...deps, version])
  const [state, setState] = useState({ key: null, data: undefined, error: null })

  useEffect(() => {
    let alive = true
    Promise.resolve()
      .then(load)
      .then(
        (data) => alive && setState({ key, data, error: null }),
        (error) => alive && setState({ key, data: undefined, error }),
      )
    return () => { alive = false }
    // `key` already encodes deps + version.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  const loading = state.key !== key
  return { data: state.data, error: loading ? null : state.error, loading, reload }
}
