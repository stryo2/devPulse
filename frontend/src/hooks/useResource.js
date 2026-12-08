import { useCallback, useEffect, useRef, useState } from "react"

/**
 * Loads `loader(signal)` whenever `key` changes.
 *
 * Loading is derived, not stored: the hook is loading whenever the settled
 * request key differs from the current one, so the flag can't desync from the
 * data. A refetch keeps the previous data on screen (`isRefreshing`) instead
 * of flashing a skeleton, and a failed refresh keeps the last good data.
 *
 * Pass `key = null` to skip loading entirely (e.g. platform not connected).
 */
export const useResource = (key, loader, { errorMessage = "Something went wrong" } = {}) => {
  const [reloadToken, setReloadToken] = useState(0)
  const [settled, setSettled] = useState({ key: undefined, data: null, error: "" })

  // The loader is usually an inline closure; keep the latest without making it
  // an effect dependency (the key already captures what it depends on).
  const loaderRef = useRef(loader)
  useEffect(() => {
    loaderRef.current = loader
  })

  const fullKey = key === null ? null : `${key}::${reloadToken}`
  const isLoading = fullKey !== null && settled.key !== fullKey

  const refetch = useCallback(() => setReloadToken((value) => value + 1), [])

  useEffect(() => {
    if (fullKey === null) {
      return undefined
    }

    const controller = new AbortController()

    Promise.resolve()
      .then(() => loaderRef.current(controller.signal))
      .then((data) => {
        if (!controller.signal.aborted) {
          setSettled({ key: fullKey, data, error: "" })
        }
      })
      .catch((requestError) => {
        // An aborted request was superseded, not failed.
        if (requestError?.name === "CanceledError" || controller.signal.aborted) {
          return
        }

        setSettled((previous) => ({
          key: fullKey,
          data: previous.data,
          error: requestError?.response
            ? requestError.response.data?.message || errorMessage
            : "Can't reach the DevPulse server. Check your connection and try again.",
          status: requestError?.response?.status
        }))
      })

    return () => controller.abort()
  }, [fullKey, errorMessage])

  return {
    data: fullKey === null ? null : settled.data,
    error: isLoading ? "" : settled.error,
    status: isLoading ? undefined : settled.status,
    refetch,
    isLoading,
    isInitialLoad: isLoading && !settled.data,
    isRefreshing: isLoading && Boolean(settled.data)
  }
}
