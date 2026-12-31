import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const script = fileURLToPath(new URL("./check-articles.ts", import.meta.url))

function checkFixture(article: string) {
  const output = mkdtempSync(join(tmpdir(), "quartz-article-check-"))
  try {
    mkdirSync(join(output, "static"))
    writeFileSync(
      join(output, "static", "contentIndex.json"),
      JSON.stringify({ post: { filePath: "post.md" }, index: { filePath: "index.md" } }),
    )
    writeFileSync(join(output, "post.html"), `<article class="popover-hint">${article}</article>`)
    writeFileSync(join(output, "index.html"), '<h1 id="welcome">Welcome</h1>')
    return spawnSync(process.execPath, ["--import", "tsx", script, output], { encoding: "utf8" })
  } finally {
    rmSync(output, { recursive: true, force: true })
  }
}

test("accepts working old fragments, encoded links, and explicit decorative alt text", () => {
  const result = checkFixture(`
    <h1 id="intro">Intro</h1>
    <h2 id="café"><a href="#caf%C3%A9">Café</a></h2>
    <div id="old-heading"></div>
    <a href="./post.html#old-heading">Old heading</a>
    <a href="https://riceset.com/#welcome">Home heading</a>
    <a href="https://example.com/#unverified">External link</a>
    <img src="/decorative.svg" alt="">
    <img src="/counter.webp" alt="The counter at zero">
  `)
  assert.equal(result.status, 0, result.stderr)
})

test("fails the build with the Markdown filename and each problem", () => {
  const result = checkFixture(`
    <h1 id="intro">Intro</h1>
    <h3 id="">Missing level and ID</h3>
    <a href="#missing">Missing fragment</a>
    <a href="/missing#heading">Missing page</a>
    <img src="/one.webp" alt="Screenshot 1">
    <img src="/two.webp">
    <img src="/three.webp" alt="placeholder image">
  `)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /content\/post\.md: Skipped heading level: H1 to H3/)
  assert.match(result.stderr, /needs a unique, nonempty heading ID/)
  assert.match(result.stderr, /Broken heading link "#missing"/)
  assert.match(result.stderr, /Broken heading link "\/missing#heading"/)
  assert.match(result.stderr, /placeholder alt text "Screenshot 1"/)
  assert.match(result.stderr, /missing alt text/)
  assert.match(result.stderr, /placeholder alt text "placeholder image"/)
})
