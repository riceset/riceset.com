import { registerEscapeHandler, removeAllChildren } from "./util"

interface Position {
  x: number
  y: number
}

class DiagramPanZoom {
  private isDragging = false
  private startPan: Position = { x: 0, y: 0 }
  private currentPan: Position = { x: 0, y: 0 }
  private scale = 1
  private readonly MIN_SCALE = 0.25
  private readonly MAX_SCALE = 3
  private readonly ZOOM_STEP = 1.25
  // A diagram that would have to be smaller than this to fit starts at its top instead
  private readonly MIN_FIT = 0.75

  cleanups: (() => void)[] = []

  constructor(
    private container: HTMLElement,
    private content: HTMLElement,
    private controls: HTMLElement,
  ) {
    this.setupEventListeners()
    this.setupNavigationControls()
    this.resetTransform()
  }

  private setupEventListeners() {
    // Mouse drag events
    const mouseDownHandler = this.onMouseDown.bind(this)
    const mouseMoveHandler = this.onMouseMove.bind(this)
    const mouseUpHandler = this.onMouseUp.bind(this)

    // Touch drag events
    const touchStartHandler = this.onTouchStart.bind(this)
    const touchMoveHandler = this.onTouchMove.bind(this)
    const touchEndHandler = this.onTouchEnd.bind(this)

    const resizeHandler = this.resetTransform.bind(this)
    const wheelHandler = this.onWheel.bind(this)

    this.container.addEventListener("mousedown", mouseDownHandler)
    document.addEventListener("mousemove", mouseMoveHandler)
    document.addEventListener("mouseup", mouseUpHandler)

    this.container.addEventListener("touchstart", touchStartHandler, { passive: false })
    document.addEventListener("touchmove", touchMoveHandler, { passive: false })
    document.addEventListener("touchend", touchEndHandler)

    window.addEventListener("resize", resizeHandler)
    this.container.addEventListener("wheel", wheelHandler, { passive: false })

    this.cleanups.push(
      () => this.container.removeEventListener("wheel", wheelHandler),
      () => this.container.removeEventListener("mousedown", mouseDownHandler),
      () => document.removeEventListener("mousemove", mouseMoveHandler),
      () => document.removeEventListener("mouseup", mouseUpHandler),
      () => this.container.removeEventListener("touchstart", touchStartHandler),
      () => document.removeEventListener("touchmove", touchMoveHandler),
      () => document.removeEventListener("touchend", touchEndHandler),
      () => window.removeEventListener("resize", resizeHandler),
    )
  }

  cleanup() {
    for (const cleanup of this.cleanups) {
      cleanup()
    }
  }

  private setupNavigationControls() {
    this.onClick(".mermaid-zoom-in", () => this.zoom(this.ZOOM_STEP))
    this.onClick(".mermaid-zoom-out", () => this.zoom(1 / this.ZOOM_STEP))
    this.onClick(".mermaid-reset", () => this.resetTransform())
  }

  private onClick(selector: string, handler: () => void) {
    const button = this.controls.querySelector(selector)!
    button.addEventListener("click", handler)
    this.cleanups.push(() => button.removeEventListener("click", handler))
  }

  // Two fingers on a trackpad move the diagram, and pinching zooms
  private onWheel(e: WheelEvent) {
    e.preventDefault()
    if (e.ctrlKey) {
      this.zoom(Math.exp(-e.deltaY / 100))
      return
    }
    this.currentPan = { x: this.currentPan.x - e.deltaX, y: this.currentPan.y - e.deltaY }
    this.updateTransform()
  }

  private onMouseDown(e: MouseEvent) {
    if (e.button !== 0) return // Only handle left click
    this.isDragging = true
    this.startPan = { x: e.clientX - this.currentPan.x, y: e.clientY - this.currentPan.y }
    this.container.classList.add("dragging")
  }

  private onMouseMove(e: MouseEvent) {
    if (!this.isDragging) return
    e.preventDefault()

    this.currentPan = {
      x: e.clientX - this.startPan.x,
      y: e.clientY - this.startPan.y,
    }

    this.updateTransform()
  }

  private onMouseUp() {
    this.isDragging = false
    this.container.classList.remove("dragging")
  }

  private onTouchStart(e: TouchEvent) {
    if (e.touches.length !== 1) return
    this.isDragging = true
    const touch = e.touches[0]
    this.startPan = { x: touch.clientX - this.currentPan.x, y: touch.clientY - this.currentPan.y }
  }

  private onTouchMove(e: TouchEvent) {
    if (!this.isDragging || e.touches.length !== 1) return
    e.preventDefault() // Prevent scrolling

    const touch = e.touches[0]
    this.currentPan = {
      x: touch.clientX - this.startPan.x,
      y: touch.clientY - this.startPan.y,
    }

    this.updateTransform()
  }

  private onTouchEnd() {
    this.isDragging = false
  }

  private zoom(factor: number) {
    const scale = Math.min(Math.max(this.scale * factor, this.MIN_SCALE), this.MAX_SCALE)
    const ratio = scale / this.scale

    // Keep what is in the middle of the view where it is
    const centerX = this.container.clientWidth / 2
    const centerY = this.container.clientHeight / 2
    this.currentPan = {
      x: centerX - (centerX - this.currentPan.x) * ratio,
      y: centerY - (centerY - this.currentPan.y) * ratio,
    }

    this.scale = scale
    this.updateTransform()
  }

  private updateTransform() {
    this.content.style.transform = `translate(${this.currentPan.x}px, ${this.currentPan.y}px) scale(${this.scale})`
  }

  /** Shows the whole diagram, or the top of it if it is tall. */
  private resetTransform() {
    const { width, height } = this.content.querySelector("svg")!.viewBox.baseVal
    const { clientWidth, clientHeight } = this.container
    const margin = Math.min(clientWidth * 0.02, 24)
    const fitWidth = Math.min((clientWidth - margin * 2) / width, 1)
    const fit = Math.min(fitWidth, (clientHeight - margin * 2) / height)
    this.scale = Math.max(fit >= this.MIN_FIT ? fit : fitWidth, this.MIN_SCALE)

    this.currentPan = {
      x: Math.max((clientWidth - width * this.scale) / 2, 0),
      y: Math.max((clientHeight - height * this.scale) / 2, margin),
    }
    this.updateTransform()
  }
}

const cssVars = [
  "--secondary",
  "--tertiary",
  "--gray",
  "--light",
  "--lightgray",
  "--highlight",
  "--dark",
  "--darkgray",
  "--codeFont",
] as const

// Diagrams have to be readable without zooming in. If one is so wide that its text would shrink
// below this size, it is laid out again, more compactly.
const READABLE_TEXT = 12 // px
const TEXT = { flowchart: 16, sequence: 14 }

interface Layout {
  config: Record<string, unknown>
  /** The longest line of text in a sequence diagram, in characters */
  columns?: number
}

const flowchart = (nodeSpacing: number, wrappingWidth: number, padding: number): Layout => ({
  config: { flowchart: { nodeSpacing, rankSpacing: 28, wrappingWidth, padding } },
})

const sequence = (columns: number, actorMargin: number): Layout => ({
  columns,
  config: {
    fontSize: TEXT.sequence, // Mermaid prefers this one over the three below
    sequence: {
      // A character of the code font is 0.6 times as wide as it is tall. Longer names get wider boxes.
      width: Math.ceil(columns * TEXT.sequence * 0.6) + 12,
      actorMargin,
      wrapPadding: 8, // Mermaid measures with a narrower font, so leave some room
      boxMargin: 6,
      noteMargin: 6,
      messageFontSize: TEXT.sequence,
      actorFontSize: TEXT.sequence,
      noteFontSize: TEXT.sequence,
    },
  },
})

// From the most spacious to the most compact
const LAYOUTS: Record<keyof typeof TEXT, Layout[]> = {
  flowchart: [{ config: {} }, flowchart(16, 120, 8), flowchart(10, 90, 6), flowchart(8, 70, 4)],
  sequence: [sequence(20, 30), sequence(15, 20), sequence(12, 10), sequence(9, 4), sequence(7, 2)],
}

/** Breaks text into lines, and a name that is too long where its words meet: Search|Results|View */
function wrapText(text: string, columns: number): string {
  const wrapLine = (line: string) => {
    const lines = [""]
    for (const word of line.trim().split(/\s+/)) {
      const parts =
        word.length > columns
          ? word.split(/(?<=[a-z\d])(?=[A-Z])|(?=\.\w)|(?<=[(=])|(?<=\w_)(?=\w)/)
          : [word]
      parts.forEach((part, i) => {
        const last = lines[lines.length - 1]
        const joined = last && i === 0 ? `${last} ${part}` : last + part
        if (last && joined.length > columns) lines.push(part)
        else lines[lines.length - 1] = joined
      })
    }
    return lines
  }
  return text
    .split(/<br\s*\/?>/)
    .flatMap(wrapLine)
    .join("<br/>")
}

/**
 * Wraps a sequence diagram, and measures how tall the boxes of its participants have to be. Mermaid
 * can wrap too, but it cuts names anywhere and lets them out of their boxes.
 */
function wrapSequence(source: string, columns: number) {
  let tallest = 1
  const text = source
    .split("\n")
    .map((line) => {
      const participant = line.match(/^(\s*(?:participant|actor)\s+)(.+?)(?:\s+as\s+(.+))?$/)
      if (participant) {
        const [, start, id, label] = participant
        const name = wrapText(label ?? id, columns)
        tallest = Math.max(tallest, name.split("<br/>").length)
        return `${start}${id} as ${name}`
      }
      const message = line.match(/^(\s*(?:[^:]*(?:->|-->|-x|-\))[^:]*|note\s[^:]*):\s*)(.+)$/i)
      return message ? message[1] + wrapText(message[2], columns) : line
    })
    .join("\n")

  return { text, height: tallest * TEXT.sequence * 1.2 + 20 }
}

function kindOf(source: string): keyof typeof TEXT | undefined {
  if (/^\s*sequenceDiagram/m.test(source)) return "sequence"
  if (/^\s*(flowchart|graph)\s/m.test(source)) return "flowchart"
}

let mermaidImport = undefined
document.addEventListener("nav", async () => {
  const center = document.querySelector(".center") as HTMLElement
  const nodes = center.querySelectorAll("code.mermaid") as NodeListOf<HTMLElement>
  if (nodes.length === 0) return

  const sources = [...nodes].map((node) => node.textContent!.trim())

  mermaidImport ||= await import(
    // @ts-ignore
    "https://cdnjs.cloudflare.com/ajax/libs/mermaid/11.4.0/mermaid.esm.min.mjs"
  )
  const mermaid = mermaidImport.default

  // Mermaid measures the text, so the font has to be there
  await document.fonts.load('16px "JetBrains Mono"').catch(() => {})

  // The layout each diagram ended up with, so that changing the theme doesn't search again
  const chosen: Layout[] = []

  function themeConfig() {
    const computedStyleMap = cssVars.reduce(
      (acc, key) => {
        acc[key] = window.getComputedStyle(document.documentElement).getPropertyValue(key)
        return acc
      },
      {} as Record<(typeof cssVars)[number], string>,
    )

    const darkMode = document.documentElement.getAttribute("saved-theme") === "dark"
    return {
      startOnLoad: false,
      securityLevel: "loose",
      theme: darkMode ? "dark" : "base",
      themeVariables: {
        fontFamily: computedStyleMap["--codeFont"],
        primaryColor: computedStyleMap["--light"],
        primaryTextColor: computedStyleMap["--darkgray"],
        primaryBorderColor: computedStyleMap["--tertiary"],
        lineColor: computedStyleMap["--darkgray"],
        secondaryColor: computedStyleMap["--secondary"],
        tertiaryColor: computedStyleMap["--tertiary"],
        clusterBkg: computedStyleMap["--light"],
        edgeLabelBackground: computedStyleMap["--highlight"],
        tagLabelFontSize: "14px",
        activationBkgColor: computedStyleMap["--lightgray"],
        activationBorderColor: computedStyleMap["--gray"],
      },
      er: { fontSize: 15 },
    }
  }

  let renders = 0
  async function renderDiagram(index: number) {
    const node = nodes[index]
    const source = sources[index]
    const kind = kindOf(source)
    const draw = async ({ config, columns }: Layout) => {
      const wrapped = columns ? wrapSequence(source, columns) : undefined
      const text = wrapped?.text ?? source
      mermaid.initialize({
        ...themeConfig(),
        ...config,
        ...(wrapped && { sequence: { ...(config.sequence as object), height: wrapped.height } }),
      })
      const { svg } = await mermaid.render(`mermaid-${index}-${renders++}`, text)
      node.innerHTML = svg
      const diagram = node.querySelector("svg")!
      // Lines are drawn over the messages; put the messages back on top
      diagram.append(...diagram.querySelectorAll(":scope > .messageText"))

      // Mermaid leaves some text and arrows outside the edges
      const box = diagram.getBBox()
      const margin = 8
      const width = box.width + margin * 2
      const height = box.height + margin * 2
      diagram.setAttribute("viewBox", `${box.x - margin} ${box.y - margin} ${width} ${height}`)
      diagram.removeAttribute("height")
      diagram.style.maxWidth = `${width}px`
      return (kind ? TEXT[kind] : 16) * Math.min(node.clientWidth / width, 1)
    }

    const layouts = chosen[index]
      ? [chosen[index]]
      : kind
        ? LAYOUTS[kind]
        : [{ config: {} } as Layout]
    let best = { text: 0, layout: layouts[0] }
    for (const layout of layouts) {
      const text = await draw(layout)
      if (text > best.text) best = { text, layout }
      if (text >= READABLE_TEXT) break
      if (layout === layouts[layouts.length - 1] && best.layout !== layout) await draw(best.layout)
    }
    chosen[index] = best.layout
  }

  // One at a time: the configuration is shared by all diagrams
  let queue = Promise.resolve()
  const renderAll = () => {
    queue = queue.then(async () => {
      for (let i = 0; i < nodes.length; i++) {
        await renderDiagram(i).catch((error) => console.error(error))
      }
    })
    return queue
  }

  await renderAll()
  document.addEventListener("themechange", renderAll)

  // A phone that is turned around has room for another layout
  let width = nodes[0].clientWidth
  let resizeTimer: number | undefined
  const onResize = () => {
    window.clearTimeout(resizeTimer)
    resizeTimer = window.setTimeout(() => {
      if (nodes[0].clientWidth === width) return
      width = nodes[0].clientWidth
      chosen.length = 0
      renderAll()
    }, 200)
  }
  window.addEventListener("resize", onResize)
  window.addCleanup(() => {
    document.removeEventListener("themechange", renderAll)
    window.removeEventListener("resize", onResize)
    window.clearTimeout(resizeTimer)
  })

  for (let i = 0; i < nodes.length; i++) {
    const codeBlock = nodes[i] as HTMLElement
    const pre = codeBlock.parentElement as HTMLPreElement
    const expandBtn = pre.querySelector(".expand-button") as HTMLButtonElement

    pre.prepend(expandBtn)

    // query popup container
    const popupContainer = pre.querySelector("#mermaid-container") as HTMLElement
    if (!popupContainer) return

    const closeBtn = popupContainer.querySelector(".mermaid-close") as HTMLButtonElement

    let panZoom: DiagramPanZoom | null = null
    function showMermaid() {
      const container = popupContainer.querySelector("#mermaid-space") as HTMLElement
      const content = popupContainer.querySelector(".mermaid-content") as HTMLElement
      const original = codeBlock.querySelector("svg")
      if (!content || !original) return
      removeAllChildren(content)

      // Clone the mermaid content, at its natural size
      const diagram = original.cloneNode(true) as SVGSVGElement
      diagram.setAttribute("width", `${original.viewBox.baseVal.width}`)
      diagram.setAttribute("height", `${original.viewBox.baseVal.height}`)
      content.appendChild(diagram)

      popupContainer.classList.add("active")
      document.documentElement.classList.add("mermaid-open")
      closeBtn.focus()

      // Initialize pan-zoom after showing the popup
      panZoom = new DiagramPanZoom(container, content, popupContainer)
    }

    function hideMermaid() {
      if (!panZoom) return
      popupContainer.classList.remove("active")
      document.documentElement.classList.remove("mermaid-open")
      panZoom.cleanup()
      panZoom = null
      expandBtn.focus()
    }

    expandBtn.addEventListener("click", showMermaid)
    closeBtn.addEventListener("click", hideMermaid)
    registerEscapeHandler(popupContainer, hideMermaid)

    window.addCleanup(() => {
      panZoom?.cleanup()
      document.documentElement.classList.remove("mermaid-open")
      expandBtn.removeEventListener("click", showMermaid)
      closeBtn.removeEventListener("click", hideMermaid)
    })
  }
})
