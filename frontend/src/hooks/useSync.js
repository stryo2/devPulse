import { useCallback, useEffect, useRef, useState } from "react"
import { fetchSyncStatus, triggerSync } from "../api/sync"
import { PLATFORM_LABEL } from "../lib/platforms"

const POLL_MS = 2000
const TIMEOUT_MS = 60000
const TERMINAL = new Set(["completed", "failed"])

/**
 * Sync Now: enqueue a job, poll its state, then refresh everything once it
 * settles. `phase` is idle | queued | running.
 *
 * If the status endpoint is unavailable the hook still refreshes, on a short
 * fixed schedule, so the button never leaves the page stale.
 */
export const useSync = ({ onSettled, notify }) => {
  const [phase, setPhase] = useState("idle")
  const timers = useRef(new Set())
  const mounted = useRef(true)

  // Latest callbacks without re-creating `sync`.
  const callbacks = useRef({ onSettled, notify })
  useEffect(() => {
    callbacks.current = { onSettled, notify }
  })

  useEffect(() => {
    mounted.current = true
    const pending = timers.current

    return () => {
      mounted.current = false
      pending.forEach(clearTimeout)
      pending.clear()
    }
  }, [])

  const later = useCallback((fn, ms) => {
    const id = setTimeout(() => {
      timers.current.delete(id)
      if (mounted.current) fn()
    }, ms)
    timers.current.add(id)
  }, [])

  const finish = useCallback((outcome, platforms = []) => {
    setPhase("idle")
    callbacks.current.onSettled?.()

    const failed = platforms.filter((p) => p.lastSyncError)

    if (outcome === "failed") {
      callbacks.current.notify?.({
        tone: "error",
        title: "Sync failed",
        body: "The sync job didn't finish. Try again in a minute."
      })
    } else if (failed.length) {
      callbacks.current.notify?.({
        tone: "error",
        title: "Synced with errors",
        body: failed
          .map((p) => `${PLATFORM_LABEL[p.platform] ?? p.platform}: ${p.lastSyncError}`)
          .join(" · ")
      })
    } else if (outcome === "timeout") {
      callbacks.current.notify?.({
        tone: "info",
        title: "Still syncing",
        body: "This is taking longer than usual. New data will appear when it lands."
      })
    } else {
      callbacks.current.notify?.({ tone: "success", title: "Sync complete" })
    }
  }, [])

  const sync = useCallback(async () => {
    if (phase !== "idle") {
      return
    }

    setPhase("queued")

    let jobId

    try {
      jobId = await triggerSync()
    } catch (error) {
      setPhase("idle")
      callbacks.current.notify?.({
        tone: "error",
        title: "Couldn't start sync",
        body: error.response?.data?.message || "Check your connection and try again."
      })
      return
    }

    const startedAt = Date.now()

    const poll = async () => {
      try {
        const status = await fetchSyncStatus(jobId)
        const state = status?.job?.state

        if (state === "active") {
          setPhase("running")
        }

        if (TERMINAL.has(state)) {
          finish(state, status.platforms)
          return
        }

        // A job that has already been cleaned up reads as null: treat as done.
        if (!status?.job && Date.now() - startedAt > POLL_MS * 2) {
          finish("completed", status?.platforms)
          return
        }
      } catch {
        // Status endpoint unavailable: fall back to a fixed refresh schedule.
        setPhase("running")
        later(() => callbacks.current.onSettled?.(), 3000)
        later(() => finish("completed"), 9000)
        return
      }

      if (Date.now() - startedAt > TIMEOUT_MS) {
        finish("timeout")
        return
      }

      later(poll, POLL_MS)
    }

    later(poll, 800)
  }, [phase, finish, later])

  return { sync, phase, isSyncing: phase !== "idle" }
}
