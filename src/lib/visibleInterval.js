/**
 * Like setInterval, but paused while the document is hidden (background tab, minimized window,
 * native app in background). Runs `fn` once when the page becomes visible again to catch up.
 * @param {() => void} fn
 * @param {number} ms
 * @returns {() => void} stop
 */
export function setVisibleInterval(fn, ms) {
  if (typeof document === 'undefined') {
    const id = setInterval(fn, ms)
    return () => clearInterval(id)
  }
  let id = null
  const start = () => {
    if (id == null) id = setInterval(fn, ms)
  }
  const pause = () => {
    if (id != null) {
      clearInterval(id)
      id = null
    }
  }
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') {
      pause()
    } else if (id == null) {
      fn()
      start()
    }
  }
  if (document.visibilityState !== 'hidden') start()
  document.addEventListener('visibilitychange', onVisibility)
  return () => {
    document.removeEventListener('visibilitychange', onVisibility)
    pause()
  }
}
