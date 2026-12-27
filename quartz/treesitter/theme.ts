// Which color each piece of code gets. It follows lua/highlights.lua in riceset/dotfiles, and the
// colors themselves (One Dark Darker, light and dark) are in styles/syntax.scss.
export type Color =
  | "red"
  | "green"
  | "yellow"
  | "blue"
  | "purple"
  | "cyan"
  | "orange"
  | "comment"
  | "strong"

export interface Style {
  color?: Color
  italic?: boolean
  bold?: boolean
  underline?: boolean
}

// As in Neovim, a capture without a style of its own uses its parent's: @keyword.return falls back
// to @keyword. A name can end in a language, like @keyword.function.objc. Captures missing from
// this list keep the plain text color.
const styles = new Map<string, Style>(
  Object.entries({
    keyword: { color: "purple", italic: true },
    "keyword.operator": { color: "purple" },
    "keyword.conditional.ternary": { color: "purple" },
    "keyword.function.objc": { color: "purple" }, // the - and + before a method
    label: { color: "purple" },

    type: { color: "yellow" },
    "type.builtin": { color: "orange" },
    module: { color: "yellow" },
    "module.builtin": { color: "cyan" },

    function: { color: "blue" },
    ["constructor" as string]: { color: "blue" },

    operator: { color: "purple" },
    variable: { color: "red" },
    "variable.builtin": { color: "red", italic: true },
    "variable.parameter": { color: "red", italic: true },
    "variable.parameter.builtin": { color: "cyan" },
    "variable.member": { color: "cyan" },
    property: { color: "cyan" },
    attribute: { color: "cyan" },

    string: { color: "green" },
    "string.escape": { color: "cyan" },
    "string.regexp": { color: "cyan" },
    "string.special": { color: "cyan" },
    "string.special.url": { color: "purple", underline: true },
    character: { color: "orange" },
    "character.special": { color: "cyan" },
    "punctuation.special": { color: "cyan" },

    constant: { color: "orange" },
    "constant.builtin": { color: "cyan" },
    number: { color: "orange" },
    boolean: { color: "orange" },

    comment: { color: "comment", italic: true },
    "comment.error": { color: "red" },
    "comment.warning": { color: "orange" },
    "comment.todo": { color: "strong", bold: true },
    "comment.note": { color: "cyan" },

    tag: { color: "red" },
    "tag.attribute": { color: "orange" },

    "markup.heading": { color: "purple", bold: true },
    "markup.strong": { bold: true },
    "markup.italic": { italic: true },
    "markup.underline": { underline: true },
    "markup.raw": { color: "cyan" },
    "markup.link.label": { color: "purple", underline: true },

    "make.symbol": { color: "purple" },
    "make.reference": { color: "yellow" },
    "make.automatic": { color: "red" },
  }),
)

export function styleFor(capture: string): Style | undefined {
  for (let name = capture; name; name = name.slice(0, Math.max(name.lastIndexOf("."), 0))) {
    if (styles.has(name)) return styles.get(name)
  }
}
