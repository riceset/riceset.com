import assert from "node:assert"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import test, { describe } from "node:test"
import { contextFor, highlight, load, luaPattern } from "."
import { QUARTZ } from "../util/path"

interface Reference {
  lang: string
  code: string[]
  neovim: string[]
}

const references: Reference[] = JSON.parse(
  readFileSync(join(QUARTZ, "treesitter", "reference.json"), "utf8"),
)

const letters: Record<string, string> = { comment: "m", strong: "s" }

describe("treesitter", () => {
  // reference.json was read off the screen of Neovim 0.12 running riceset/dotfiles
  for (const [index, { lang, code, neovim }] of references.entries()) {
    test(`colors ${lang} like Neovim (${index + 1})`, async () => {
      assert(await load(lang))
      const lines = highlight(code.join("\n"), lang)!
      const actual = lines.map((line) =>
        line
          .flatMap(({ content, color, italic }) =>
            [...content].map((char) => {
              if (!char.trim()) return " "
              const letter = color ? (letters[color] ?? color[0]) : "."
              return italic ? letter.toUpperCase() : letter
            }),
          )
          .join(""),
      )
      assert.deepStrictEqual(actual, neovim)
    })
  }

  test("leaves the code itself untouched", async () => {
    const source = '\n  let 日本 = "🍚"\n\n\tprint(日本)  \n'
    await load("swift")
    const lines = highlight(source, "swift")!
    assert.strictEqual(lines.map((l) => l.map((t) => t.content).join("")).join("\n"), source)
  })

  test("finds the code that a snippet was cut from", async () => {
    await load("swift")
    assert.deepStrictEqual(contextFor("let a = 1", "swift"), ["", ""])
    assert.deepStrictEqual(contextFor("else if b { a() }", "swift"), ["if x {} ", ""])
  })

  test("reports languages without a parser", async () => {
    assert.strictEqual(await load("cobol"), false)
    assert.strictEqual(await load("../grammars/c"), false)
    assert.strictEqual(highlight("x", "cobol"), undefined)
  })

  test("translates Lua patterns", () => {
    assert(luaPattern("^[%l_].*$").test("name"))
    assert(!luaPattern("^%u").test("name"))
    assert(luaPattern("^[-]?%d*%.%d*$").test("-1.5"))
    assert.throws(() => luaPattern("%b()"))
  })
})
