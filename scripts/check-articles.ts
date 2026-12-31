import { readFileSync } from "node:fs"
import { join, posix } from "node:path"
import { toString } from "hast-util-to-string"
import rehypeParse from "rehype-parse"
import { unified } from "unified"
import { visit } from "unist-util-visit"
import type { Element } from "hast"

const output = process.argv[2] ?? "public"
const site = new URL("https://riceset.com")
const sectionPages = new Set(["index", "about", "articles", "archive"])
const parser = unified().use(rehypeParse)
const placeholderAlt =
  /^(?:(?:(?:an?|the|placeholder|sample|test) )?(?:image|photo|picture|screenshot|figure|diagram|graphic|illustration)(?:[\s_-]*\d+)?|(?:insert image|image|(?:your )?alt text|image description) here|alt(?: text)?|placeholder|untitled|todo|tbd|(?:img|dsc)[_-]?\d+)[.!]?$/i

function readPage(file: string) {
  const elements: Element[] = []
  visit(parser.parse(readFileSync(join(output, file), "utf8")), "element", (element) => {
    elements.push(element)
  })
  const ids = new Map<string, number>()
  for (const {
    properties: { id },
  } of elements) {
    if (typeof id === "string" && id) ids.set(id, (ids.get(id) ?? 0) + 1)
  }
  return { elements, ids }
}

const pages = new Map<string, ReturnType<typeof readPage> | undefined>()
function getPage(file: string) {
  if (!pages.has(file)) {
    try {
      pages.set(file, readPage(file))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error
      pages.set(file, undefined)
    }
  }
  return pages.get(file)
}

// Resolve the same clean URLs, directory indexes and HTML paths that Quartz publishes.
function findPage(pathname: string) {
  const path = posix.normalize(decodeURIComponent(pathname)).replace(/^\//, "")
  if (path.includes("\\") || path.includes("\0")) return undefined
  if (!path || path.endsWith("/")) return getPage(path + "index.html")
  if (path.endsWith(".html")) return getPage(path)
  return getPage(path + ".html") ?? getPage(path + "/index.html")
}

function hasFragment(url: URL, fragment: string) {
  const page = findPage(url.pathname)
  if (!page) return false
  const idCount = page.ids.get(fragment) ?? 0
  if (idCount || fragment.toLowerCase() === "top") return idCount <= 1
  return page.elements.some(
    (element) => element.tagName === "a" && element.properties.name === fragment,
  )
}

function checkArticle(slug: string, source: string) {
  const report = (message: string) => errors.push(`${source}: ${message}`)
  const page = getPage(slug + ".html")
  const article = page?.elements.find(
    ({ tagName, properties }) =>
      tagName === "article" &&
      Array.isArray(properties.className) &&
      properties.className.includes("popover-hint"),
  )
  if (!page || !article) {
    report("No rendered article found. Run the Quartz build first.")
    return
  }

  const route = slug.endsWith("/index") ? slug.slice(0, -"index".length) : slug
  const url = new URL(encodeURI("/" + route), site)
  let previousLevel = 0
  visit(article, "element", (element) => {
    const { tagName, properties } = element
    if (/^h[1-6]$/.test(tagName)) {
      const level = Number(tagName[1])
      const title = toString(element).trim()
      if (level > previousLevel + 1) {
        report(
          `Skipped heading level: ${previousLevel ? `H${previousLevel} to ` : "starts at "}H${level} “${title}”.`,
        )
      }
      if (level === 1 && previousLevel) report(`Extra H1 “${title}”.`)
      const id = properties.id
      if (typeof id !== "string" || !id.trim() || page.ids.get(id) !== 1) {
        report(`H${level} “${title}” needs a unique, nonempty heading ID.`)
      }
      previousLevel = level
    }

    if (tagName === "img") {
      const { alt, src } = properties
      const name = `Image ${JSON.stringify(src ?? "")}`
      // Explicit alt="" is valid for a decorative image.
      if (typeof alt !== "string") {
        report(`${name} is missing alt text. Use alt="" for a decorative image.`)
      } else if (
        alt !== "" &&
        (!alt.trim() ||
          placeholderAlt.test(alt.trim()) ||
          /^[^/]+\.(?:avif|gif|jpe?g|png|svg|webp)$/i.test(alt.trim()))
      ) {
        report(`${name} has placeholder alt text ${JSON.stringify(alt)}.`)
      }
    }

    if (tagName === "a" && typeof properties.href === "string" && properties.href.includes("#")) {
      const { href } = properties
      try {
        const target = new URL(href, url)
        if (target.hostname !== site.hostname || !/^https?:$/.test(target.protocol)) return
        // Text fragments and document/media fragments are outside the HTML heading check.
        const hash = target.hash.slice(1).split(":~:")[0]
        if (!hash || /\.(?:pdf|svg|xml|avif|gif|jpe?g|png|webp|mp4|webm)$/i.test(target.pathname)) {
          return
        }
        if (!hasFragment(target, decodeURIComponent(hash))) {
          report(`Broken heading link ${JSON.stringify(href)}.`)
        }
      } catch (error) {
        if (
          !(
            error instanceof URIError || (error as NodeJS.ErrnoException).code === "ERR_INVALID_URL"
          )
        ) {
          throw error
        }
        report(`Invalid heading link ${JSON.stringify(href)}.`)
      }
    }
  })
  if (!previousLevel) report("Article needs an H1.")
}

const index = JSON.parse(readFileSync(join(output, "static/contentIndex.json"), "utf8")) as Record<
  string,
  { filePath: string }
>
// Same scope as the Articles and Archive pages, including future published posts.
const articles = Object.entries(index).filter(
  ([slug]) => !sectionPages.has(slug) && !slug.startsWith("notes/"),
)
if (!articles.length) throw new Error("The Quartz content index contains no published articles.")
const errors: string[] = []
for (const [slug, { filePath }] of articles) checkArticle(slug, `content/${filePath}`)
if (errors.length) {
  console.error(errors.join("\n"))
  process.exitCode = 1
} else {
  console.log(
    `Checked heading links, heading levels, and image alt text in ${articles.length} articles.`,
  )
}
