// Rebuilds grammars/ and queries/ from the versions that riceset/dotfiles pins, so the site and
// Neovim highlight code the same way. Run it from the root of the repository:
//   node quartz/treesitter/update.mjs
// To try changes to the dotfiles before pushing them, add the path of your copy at the end.
// The first run downloads the compiler (wasi-sdk), and all of it takes a few minutes.
import { execFile } from "node:child_process"
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { brotliCompress, constants } from "node:zlib"

// To color another language, add its nvim-treesitter name here and run this file
const LANGUAGES = [
  "bash",
  "c",
  "cpp",
  "css",
  "dockerfile",
  "go",
  "html",
  "javascript",
  "json",
  "lua",
  "make",
  "objc",
  "python",
  "ruby",
  "rust",
  "sql",
  "swift",
  "toml",
  "tsx",
  "typescript",
  "yaml",
  // these appear inside the others: TODO and links in comments, and regular expressions
  "comment",
  "jsdoc",
  "regex",
]
const TREE_SITTER_CLI = "tree-sitter-cli@0.27.3"

const here = dirname(fileURLToPath(import.meta.url))
const work = mkdtempSync(join(tmpdir(), "treesitter-"))
const run = (cwd, command, ...args) => promisify(execFile)(command, args, { cwd })

async function clone(name, url, revision) {
  const dir = join(work, name)
  mkdirSync(dir)
  await run(dir, "git", "init", "-q")
  await run(dir, "git", "fetch", "-q", "--depth", "1", url, revision)
  await run(dir, "git", "checkout", "-q", "FETCH_HEAD")
  return dir
}

const dotfiles =
  process.argv[2] ?? (await clone("dotfiles", "https://github.com/riceset/dotfiles", "HEAD"))
const nvim = join(dotfiles, "dot_config", "nvim")
const lock = JSON.parse(readFileSync(join(nvim, "lazy-lock.json"), "utf8"))
const nvimTreesitter = await clone(
  "nvim-treesitter",
  "https://github.com/nvim-treesitter/nvim-treesitter",
  lock["nvim-treesitter"].commit,
)
const parsers = readFileSync(join(nvimTreesitter, "lua/nvim-treesitter/parsers.lua"), "utf8")

function readQuery(lang, name) {
  const path = join(nvimTreesitter, "runtime/queries", lang, `${name}.scm`)
  if (!existsSync(path)) return ""
  const own = readFileSync(path, "utf8")
  const parents = own.match(/^; inherits: (.+)$/m)?.[1].split(",") ?? []
  const inherited = parents.map((parent) => readQuery(parent.trim(), name))
  const extra = join(nvim, "after/queries", lang, `${name}.scm`)
  return [...inherited, own, existsSync(extra) ? readFileSync(extra, "utf8") : ""]
    .filter(Boolean)
    .join("\n")
}

rmSync(join(here, "grammars"), { recursive: true, force: true })
rmSync(join(here, "queries"), { recursive: true, force: true })
mkdirSync(join(here, "grammars"), { recursive: true })

const sources = {}
async function build(lang) {
  const info = parsers.match(new RegExp(`\\n  ${lang} = \\{([\\s\\S]*?)\\n  \\},`))?.[1]
  if (!info) throw new Error(`nvim-treesitter has no parser called ${lang}`)
  const field = (key) => info.match(new RegExp(`\\b${key} = '?([^',\\n]+)`))?.[1]

  const repo = await clone(`parser-${lang}`, field("url"), field("revision"))
  const dir = join(repo, field("location") ?? "")
  if (field("generate"))
    await run(dir, "npx", "-y", TREE_SITTER_CLI, "generate", "src/grammar.json")
  const wasm = join(work, `${lang}.wasm`)
  await run(dir, "npx", "-y", TREE_SITTER_CLI, "build", "--wasm", "-o", wasm, ".")
  const compressed = await promisify(brotliCompress)(readFileSync(wasm), {
    params: { [constants.BROTLI_PARAM_QUALITY]: 9, [constants.BROTLI_PARAM_LGWIN]: 24 },
  })
  writeFileSync(join(here, "grammars", `${lang}.wasm.br`), compressed)
  const license = readdirSync(repo).find((name) => /^(licen[sc]e|copying)/i.test(name))
  if (!license) throw new Error(`${lang} has no license file`)
  cpSync(join(repo, license), join(here, "grammars", `${lang}.LICENSE`))
  sources[lang] = `${field("url")}/tree/${field("revision")}`

  mkdirSync(join(here, "queries", lang), { recursive: true })
  for (const name of ["highlights", "injections"]) {
    const query = readQuery(lang, name)
    if (query) writeFileSync(join(here, "queries", lang, `${name}.scm`), query)
  }
  console.log(`${lang}: ${Math.round(compressed.length / 1024)} KB`)
}

// A few at a time: the compiler needs a lot of memory
const queue = [...LANGUAGES]
await build(queue.shift()) // alone, because the first one downloads the compiler
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length > 0) await build(queue.shift())
  }),
)

cpSync(join(nvimTreesitter, "LICENSE"), join(here, "queries", "LICENSE"))
sources["queries"] =
  `https://github.com/nvim-treesitter/nvim-treesitter/tree/${lock["nvim-treesitter"].commit}`
writeFileSync(
  join(here, "sources.json"),
  JSON.stringify(sources, Object.keys(sources).sort(), 2) + "\n",
)
rmSync(work, { recursive: true, force: true })
