// The "+N" after an org: on desktop it's pure CSS hover. On touch screens there is no hover,
// so a tap opens the name and it dismisses itself after a moment (or on the next tap elsewhere).

const DISMISS_MS = 2500

const setup = () => {
  if (window.matchMedia("(hover: hover)").matches) return

  let timer: number | undefined
  let current: Element | null = null

  const close = () => {
    window.clearTimeout(timer)
    current?.classList.remove("open")
    current = null
  }

  const onTap = (e: Event) => {
    const plus = (e.target as Element).closest(".about-entry-plus")
    const wasOpen = plus !== null && plus === current
    close()
    if (!plus || wasOpen) return
    current = plus
    plus.classList.add("open")
    timer = window.setTimeout(close, DISMISS_MS)
  }

  document.addEventListener("click", onTap)
  window.addCleanup?.(() => {
    close()
    document.removeEventListener("click", onTap)
  })
}

document.addEventListener("nav", setup)
