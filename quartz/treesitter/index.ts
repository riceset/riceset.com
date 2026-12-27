// Tree-sitter syntax highlighting at build time, the way Neovim does it: the same parsers and the
// same nvim-treesitter queries. See README.md in this folder.
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { brotliDecompressSync } from "node:zlib"
import { Language, Node, Parser, Query, Range } from "web-tree-sitter"
import { QUARTZ } from "../util/path"
import { Style, styleFor } from "./theme"

export interface Token extends Style {
  content: string
  offset: number
}

interface Grammar {
  parser: Parser
  highlights: Query
  injections?: Query
}

type Captures = { name: string; node: Node }[]
type Predicate = ReturnType<Query["predicatesForPattern"]>[number]

const ROOT = join(QUARTZ, "treesitter")
const DEFAULT_PRIORITY = 100
const ALIASES: Record<string, string> = {
  docker: "dockerfile",
  golang: "go",
  h: "c",
  hpp: "cpp",
  js: "javascript",
  jsx: "javascript",
  m: "objc",
  makefile: "make",
  "objective-c": "objc",
  rb: "ruby",
  rs: "rust",
  ts: "typescript",
  yml: "yaml",
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  "c++": "cpp",
  py: "python",
}

const grammars = new Map<string, Promise<Grammar | undefined>>()
const loaded = new Map<string, Grammar>()
let runtime: Promise<void> | undefined

const canonical = (lang: string) => ALIASES[lang.toLowerCase()] ?? lang.toLowerCase()

function readQuery(lang: string, name: string): string | undefined {
  const path = join(ROOT, "queries", lang, `${name}.scm`)
  if (!existsSync(path)) return undefined
  // Neovim can also set a value on a single capture. web-tree-sitter rejects that, and here it only
  // marks links and folds, so give it a name that is ignored.
  return readFileSync(path, "utf8").replace(/#set! @/g, "#set-capture! @")
}

async function loadGrammar(lang: string): Promise<Grammar | undefined> {
  const path = join(ROOT, "grammars", `${lang}.wasm.br`)
  if (!/^\w+$/.test(lang) || !existsSync(path)) return undefined

  runtime ??= Parser.init()
  await runtime
  const language = await Language.load(brotliDecompressSync(readFileSync(path)))
  const parser = new Parser()
  parser.setLanguage(language)

  const injectionSource = readQuery(lang, "injections")
  const injections = injectionSource ? new Query(language, injectionSource) : undefined
  const grammar = {
    parser,
    highlights: new Query(language, readQuery(lang, "highlights")!),
    injections,
  }
  loaded.set(lang, grammar)

  // Languages inside this one, such as a regex in a Swift string
  const nested = [...(injectionSource ?? "").matchAll(/injection\.language "(\w+)"/g)]
  await Promise.all(nested.map(([, name]) => load(name)))
  return grammar
}

/** Loads the parser for a language. Resolves to false if there isn't one in grammars/. */
export async function load(lang: string): Promise<boolean> {
  const name = canonical(lang)
  if (!grammars.has(name)) grammars.set(name, loadGrammar(name))
  // A language that contains itself (bash in bash) must not wait for its own promise
  return loaded.has(name) || (await grammars.get(name)) !== undefined
}

/** Turns a Lua pattern, as used by #lua-match?, into a regular expression. */
export function luaPattern(pattern: string): RegExp {
  const classes: Record<string, string> = {
    a: "a-zA-Z",
    d: "0-9",
    l: "a-z",
    s: "\\s",
    u: "A-Z",
    w: "a-zA-Z0-9",
  }
  let out = ""
  let inSet = false
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i]
    if (c === "%") {
      const next = pattern[++i]
      if (classes[next]) out += inSet ? classes[next] : `[${classes[next]}]`
      else if (/[a-zA-Z0-9]/.test(next)) throw new Error(`Unsupported Lua pattern: ${pattern}`)
      else out += `\\${next}`
    } else if (inSet) {
      if (c === "]") inSet = false
      out += c === "[" || c === "\\" ? `\\${c}` : c
    } else if (c === "[") {
      inSet = true
      out += c
      if (pattern[i + 1] === "^") out += pattern[++i]
    } else if (c === "-") {
      out += "*?"
    } else {
      out += /[\\/{}|]/.test(c) ? `\\${c}` : c
    }
  }
  return new RegExp(out)
}

const luaPatterns = new Map<string, RegExp>()

function hasAncestor(node: Node, types: string[]): boolean {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (types.includes(parent.type)) return true
  }
  return false
}

// web-tree-sitter handles #eq? and #any-of? by itself; these are the ones Neovim adds
function matches({ operator, operands }: Predicate, captures: Captures): boolean {
  const [target, ...rest] = operands
  const values = rest.map((operand) => (operand.type === "string" ? operand.value : operand.name))
  const nodes = captures.filter((c) => target.type === "capture" && c.name === target.name)
  const negated = operator.startsWith("not-")

  const test = (node: Node): boolean => {
    switch (operator.replace(/^not-/, "")) {
      case "lua-match?": {
        const [pattern] = values
        if (!luaPatterns.has(pattern)) luaPatterns.set(pattern, luaPattern(pattern))
        return luaPatterns.get(pattern)!.test(node.text)
      }
      case "contains?":
        return values.some((value) => node.text.includes(value))
      case "has-parent?":
        return node.parent !== null && values.includes(node.parent.type)
      case "has-ancestor?":
        return hasAncestor(node, values)
      default:
        throw new Error(`Unsupported Tree-sitter predicate: #${operator}`)
    }
  }
  return nodes.every(({ node }) => test(node) !== negated)
}

function* run(query: Query, root: Node) {
  for (const match of query.matches(root)) {
    const predicates = query.predicatesForPattern(match.patternIndex)
    const directives = predicates.filter((p) => p.operator.endsWith("!"))
    if (
      predicates.every((p) => p.operator.endsWith("!") || matches(p, match.captures as Captures))
    ) {
      yield { ...match, directives }
    }
  }
}

interface Span {
  start: number
  end: number
  priority: number
  style: Style
}

function collectHighlights(query: Query, lang: string, root: Node, ranges?: Range[]): Span[] {
  const key = (pattern: number, name: string, node: Node) => `${pattern} ${name} ${node.id}`
  const accepted = new Set<string>()
  for (const { captures, patternIndex } of run(query, root)) {
    for (const { name, node } of captures) accepted.add(key(patternIndex, name, node))
  }

  // captures() returns them in the order Neovim draws them, but without the rest of their match,
  // which the predicates above need
  const spans: Span[] = []
  for (const { name, node, patternIndex, setProperties } of query.captures(root)) {
    const style = name.startsWith("_") ? undefined : styleFor(`${name}.${lang}`)
    if (!style || !accepted.has(key(patternIndex, name, node))) continue
    const priority = Number(setProperties?.priority ?? DEFAULT_PRIORITY)
    // Code inside other code only colors its own part
    for (const range of ranges ?? [node]) {
      const start = Math.max(node.startIndex, range.startIndex)
      const end = Math.min(node.endIndex, range.endIndex)
      if (start < end) spans.push({ start, end, priority, style })
    }
  }
  return spans
}

function injectedRanges(node: Node, includeChildren: boolean): Range[] {
  const range = (
    startIndex: number,
    startPosition: Node["startPosition"],
    endIndex: number,
    endPosition: Node["endPosition"],
  ): Range => ({ startIndex, startPosition, endIndex, endPosition })

  if (includeChildren) {
    return [range(node.startIndex, node.startPosition, node.endIndex, node.endPosition)]
  }
  const ranges: Range[] = []
  let index = node.startIndex
  let position = node.startPosition
  for (const child of node.namedChildren) {
    if (!child) continue
    if (child.startIndex > index) {
      ranges.push(range(index, position, child.startIndex, child.startPosition))
    }
    index = child.endIndex
    position = child.endPosition
  }
  if (node.endIndex > index) ranges.push(range(index, position, node.endIndex, node.endPosition))
  return ranges
}

// #offset! moves the edges of a node, for example to leave out the quotes of a string
function applyOffset(ranges: Range[], [startRow, startCol, endRow, endCol]: number[]): Range[] {
  if (startRow || endRow) throw new Error("Tree-sitter #offset! across lines is not supported")
  if (ranges.length === 0) return ranges
  const moved = ranges.map((r) => ({ ...r }))
  const first = moved[0]
  const last = moved[moved.length - 1]
  first.startIndex += startCol
  first.startPosition = {
    ...first.startPosition,
    column: first.startPosition.column + startCol,
  }
  last.endIndex += endCol
  last.endPosition = { ...last.endPosition, column: last.endPosition.column + endCol }
  return moved.filter((r) => r.endIndex > r.startIndex)
}

// Articles often show a piece of a larger file, such as an "else" without its "if". Parsing it
// inside code like this gives it the colors it has in the whole file.
const CONTEXTS: Record<string, [before: string, after: string][]> = {
  c: [["void f() {\n", "\n;}"]],
  cpp: [["void f() {\n", "\n;}"]],
  objc: [["void f() {\n", "\n;}"]],
  swift: [
    ["if x {} ", ""],
    ["protocol P {\n", "\n}"],
    ["[\n", "\n]"],
  ],
}

function countErrors(source: string, lang: string): number {
  const tree = loaded.get(lang)!.parser.parse(source)
  if (!tree) return Infinity
  const count = (node: Node): number => {
    if (node.isError || node.isMissing) return 1
    if (!node.hasError) return 0
    return node.children.reduce((sum, child) => sum + (child ? count(child) : 0), 0)
  }
  const errors = count(tree.rootNode)
  tree.delete()
  return errors
}

/** The code around a piece of code that makes it parse best; nothing for a complete one. */
export function contextFor(source: string, language: string): [before: string, after: string] {
  const lang = canonical(language)
  let best: [string, string] = ["", ""]
  let fewest = CONTEXTS[lang] ? countErrors(source + "\n", lang) : 0
  for (const context of CONTEXTS[lang] ?? []) {
    if (fewest === 0) break
    const errors = countErrors(`${context[0]}${source}${context[1]}\n`, lang)
    if (errors < fewest) {
      fewest = errors
      best = context
    }
  }
  return best
}

function highlightTree(source: string, lang: string, ranges?: Range[]): Span[] {
  const grammar = loaded.get(lang)
  if (!grammar) return []
  const tree = grammar.parser.parse(source, null, ranges && { includedRanges: ranges })
  if (!tree) return []

  try {
    const spans = collectHighlights(grammar.highlights, lang, tree.rootNode, ranges)
    if (!grammar.injections) return spans

    const injected: { lang: string; ranges: Range[] }[] = []
    const combined = new Map<string, Range[]>()
    for (const match of run(grammar.injections, tree.rootNode)) {
      const properties = match.setProperties ?? {}
      const name =
        properties["injection.language"] ??
        ("injection.self" in properties
          ? lang
          : match.captures.find((c) => c.name === "injection.language")?.node.text)
      if (!name || !loaded.has(canonical(name))) continue

      const offset = match.directives.find((d) => d.operator === "offset!")
      const amounts = offset?.operands
        .slice(1)
        .map((o) => Number(o.type === "string" ? o.value : NaN))
      for (const { name: capture, node } of match.captures) {
        if (capture !== "injection.content") continue
        const content = injectedRanges(node, "injection.include-children" in properties)
        const moved = amounts ? applyOffset(content, amounts) : content
        if ("injection.combined" in properties) {
          const key = canonical(name)
          combined.set(key, [...(combined.get(key) ?? []), ...moved])
        } else {
          injected.push({ lang: canonical(name), ranges: moved })
        }
      }
    }
    for (const [name, all] of combined) injected.push({ lang: name, ranges: all })
    for (const child of injected) {
      if (child.ranges.length) spans.push(...highlightTree(source, child.lang, child.ranges))
    }
    return spans
  } finally {
    tree.delete()
  }
}

// Tree-sitter sees the value of a Makefile variable as plain text, so these rules color flags, files
// and values underneath everything else (after/syntax/make.vim in riceset/dotfiles)
const MAKE_FLAG = /(?<=^|\s)--?[a-zA-Z][^\s$()]*/g
const MAKE_PATH = /[\w./%*~-]*[\w%*]\.[a-zA-Z]\w*/g
const MAKE_WORD = /[a-zA-Z0-9_][\w+-]*/g
const MAKE_VALUE = /(?<=^[^#=:]*[:?+]?=\s*)\S.*$/g

function makefileWords(source: string): Span[] {
  const spans: Span[] = []
  let offset = 0
  for (const line of source.split("\n")) {
    const next = (rule: RegExp, from: number) => {
      rule.lastIndex = from
      return rule.exec(line)
    }
    let value = next(MAKE_VALUE, 0)
    let position = 0
    while (true) {
      const flag = next(MAKE_FLAG, position)
      const path = next(MAKE_PATH, position)
      const plain = next(MAKE_WORD, position)
      // The one that starts first; if they start together, the first of this list
      const word = [flag, path, plain].reduce((first, match) =>
        match && (!first || match.index < first.index) ? match : first,
      )
      // A value starts right after the "=", unless that is already inside a flag (-std=c++98)
      if (value && value.index >= position && (!word || value.index <= word.index)) {
        const start = offset + value.index
        spans.push({
          start,
          end: start + value[0].length,
          priority: 0,
          style: { color: "green" },
        })
        value = null
      }
      if (!word) break
      const start = offset + word.index
      const end = start + word[0].length
      spans.push({
        start,
        end,
        priority: 0,
        style: { color: word === flag ? "orange" : word === path ? "blue" : "green" },
      })
      position = word.index + word[0].length
    }
    offset += line.length + 1
  }
  return spans
}

/**
 * Splits code into styled tokens, one array per line. The language has to be loaded first;
 * returns undefined if it isn't.
 */
export function highlight(source: string, language: string): Token[][] | undefined {
  const lang = canonical(language)
  if (!loaded.has(lang)) return undefined

  const [before, after] = contextFor(source, lang)
  const spans = highlightTree(`${before}${source}${after}\n`, lang).map((span) => ({
    ...span,
    start: Math.max(span.start - before.length, 0),
    end: span.end - before.length,
  }))
  if (lang === "make") spans.unshift(...makefileWords(source))
  spans.sort((a, b) => a.priority - b.priority)

  const styles: Style[] = Array.from({ length: source.length }, () => ({}))
  for (const { start, end, style } of spans) {
    for (let i = start; i < Math.min(end, source.length); i++) {
      // Later captures win, but text that is already italic stays italic, as in Neovim
      styles[i] = { ...styles[i], ...style }
    }
  }

  let offset = 0
  return source.split("\n").map((line) => {
    const tokens: Token[] = []
    for (let i = 0; i < line.length; i++) {
      const style = styles[offset + i]
      const last = tokens[tokens.length - 1]
      const same =
        last &&
        last.color === style.color &&
        last.italic === style.italic &&
        last.bold === style.bold &&
        last.underline === style.underline
      if (same) last.content += line[i]
      else tokens.push({ content: line[i], offset: offset + i, ...style })
    }
    offset += line.length + 1
    return tokens
  })
}
