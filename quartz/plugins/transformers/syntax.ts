import { Element, Root } from "hast"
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

export const SyntaxHighlighting: QuartzTransformerPlugin<Partial<Options>> = (userOpts) => {
  const opts: CodeOptions = { ...defaultOptions, ...userOpts, transformers: [treesitter] }

  return {
    name: "SyntaxHighlighting",
    htmlPlugins() {
      return [loadParsers, [rehypePrettyCode, opts]]
    },
  }
}
