import { Element, ElementContent, Root } from "hast"
import { toString } from "hast-util-to-string"
import { styleText } from "node:util"
import rehypePrettyCode, { Options as CodeOptions, Theme as CodeTheme } from "rehype-pretty-code"
import { visit } from "unist-util-visit"
import { highlight, load } from "../../treesitter"
import { QuartzTransformerPlugin } from "../types"

interface Theme extends Record<string, CodeTheme> {
  light: CodeTheme
  dark: CodeTheme
}

interface Options {
  /** Only used for languages without a Tree-sitter parser in quartz/treesitter/grammars */
  theme?: Theme
  keepBackground?: boolean
}

const defaultOptions: Options = {
  theme: {
    light: "github-light",
    dark: "github-dark",
  },
  keepBackground: false,
}

const PLAIN = new Set(["", "text", "txt", "plaintext", "plain", "mermaid"])

const warned = new Set<string>()

/** Loads the parsers that a page needs, because the highlighting itself can't wait for them. */
const loadParsers = () => async (tree: Root) => {
  const languages = new Set<string>()
  visit(tree, "element", (node: Element) => {
    if (node.tagName !== "code" || !Array.isArray(node.properties.className)) return
    for (const name of node.properties.className) {
      const lang = String(name).match(/^language-(.+)$/)?.[1]
      if (lang && !PLAIN.has(lang)) languages.add(lang)
    }
  })
  await Promise.all(
    [...languages].map(async (lang) => {
      if ((await load(lang)) || warned.has(lang)) return
      warned.add(lang)
      console.warn(
        styleText(
          "yellow",
          `\nNo Tree-sitter parser for "${lang}" code, so it uses Shiki's colors (see quartz/treesitter/README.md)`,
        ),
      )
    }),
  )
}

const CJK = /[\u3040-\u30ff\u3400-\u9fff]/

/** Marks inline code that is a word in Japanese or Chinese rather than code. */
const markCjk = () => (tree: Root) => {
  visit(tree, "element", (node: Element, _index, parent) => {
    if (node.tagName !== "code" || (parent as Element | undefined)?.tagName === "pre") return
    const text = toString(node)
    if (CJK.test(text) && !/[a-z]/i.test(text)) node.properties.className = ["cjk"]
  })
}

type Transformer = NonNullable<CodeOptions["transformers"]>[number]

// rehype-pretty-code still builds the block (lines, titles, highlighted lines); this replaces the
// colors inside it with Tree-sitter's
const treesitter: Transformer = {
  name: "treesitter",
  tokens() {
    const lines = highlight(this.source, this.options.lang)
    return lines?.map((line) =>
      line.map(({ content, offset, color, italic, bold, underline }) => {
        const classes = [
          color && `ts-${color}`,
          italic && "ts-italic",
          bold && "ts-bold",
          underline && "ts-underline",
        ].filter(Boolean)
        return {
          content,
          offset,
          htmlStyle: {},
          htmlAttrs: (classes.length > 0 ? { class: classes.join(" ") } : {}) as Record<
            string,
            string
          >,
        }
      }),
    )
  },
}

// Good places to break a long line: after an opening bracket, and before .method, -> and ::
const BREAK = /(?<=[([{])(?=[^\s)\]}])|(?<=[\w)\]}?!])(?=\.[a-zA-Z_]|->|::)/
// Pairs that a browser would otherwise split
const KEEP = /(->|\\\()/

const keepTogether = (value: string): Element => ({
  type: "element",
  tagName: "span",
  properties: { className: ["ts-keep"] },
  children: [{ type: "text", value }],
})

const breakable = (text: string): ElementContent[] =>
  text.split(BREAK).flatMap((part, i): ElementContent[] => [
    ...(i > 0
      ? [{ type: "element", tagName: "wbr", properties: {}, children: [] } as Element]
      : []),
    ...part
      .split(KEEP)
      .filter((piece) => piece !== "")
      .map((piece) =>
        KEEP.test(piece) ? keepTogether(piece) : ({ type: "text", value: piece } as const),
      ),
  ])

/** Marks where a line can break when it doesn't fit. */
const prepareLine = (line: Element) => {
  const visitChildren = (parent: Element) => {
    parent.children = parent.children.flatMap((child): ElementContent[] => {
      if (child.type === "element") visitChildren(child)
      return child.type === "text" ? breakable(child.value) : [child]
    })
  }
  visitChildren(line)

  // Pieces of one color are separate elements, so look for breaks between them too
  line.children = line.children.flatMap((child, i, all) => {
    const before = all[i - 1] ? toString(all[i - 1]) : ""
    const joint = before.slice(-2) + toString(child).slice(0, 2)
    const at = [...joint.matchAll(new RegExp(BREAK, "g"))].some(
      (match) => match.index === before.slice(-2).length,
    )
    return at
      ? [{ type: "element", tagName: "wbr", properties: {}, children: [] } as Element, child]
      : [child]
  })
}

export const SyntaxHighlighting: QuartzTransformerPlugin<Partial<Options>> = (userOpts) => {
  const opts: CodeOptions = {
    ...defaultOptions,
    ...userOpts,
    transformers: [treesitter],
    onVisitLine: prepareLine,
  }

  return {
    name: "SyntaxHighlighting",
    htmlPlugins() {
      return [markCjk, loadParsers, [rehypePrettyCode, opts]]
    },
  }
}
