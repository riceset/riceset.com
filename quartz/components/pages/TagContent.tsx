import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import { SortFn, byDateAndAlphabetical } from "../PageList"
import { ArticleList, ArticlesByYear } from "../HomeArticles"
import { FullSlug, getAllSegmentPrefixes, resolveRelative, simplifySlug } from "../../util/path"
import { Root } from "hast"
import { htmlToJsx } from "../../util/jsx"
import { i18n } from "../../i18n"
import { ComponentChildren } from "preact"

interface TagContentOptions {
  sort?: SortFn
}

// Tag pages look like the Archive: the same title, the same list (styles/homeArticles.scss).
export default ((opts?: TagContentOptions) => {
  const TagContent: QuartzComponent = (props: QuartzComponentProps) => {
    const { tree, fileData, allFiles, cfg } = props
    const slug = fileData.slug

    if (!(slug?.startsWith("tags/") || slug === "tags")) {
      throw new Error(`Component "TagContent" tried to render a non-tag page: ${slug}`)
    }

    const tag = simplifySlug(slug.slice("tags/".length) as FullSlug)
    const tagsOf = (file: (typeof allFiles)[number]) =>
      (file.frontmatter?.tags ?? []).flatMap(getAllSegmentPrefixes)
    const allPagesWithTag = (tag: string) =>
      allFiles
        .filter((file) => tagsOf(file).includes(tag))
        .sort(opts?.sort ?? byDateAndAlphabetical(cfg))

    const content = (
      (tree as Root).children.length === 0
        ? fileData.description
        : htmlToJsx(fileData.filePath!, tree)
    ) as ComponentChildren
    const isIndex = tag === "/"
    const tags = [...new Set(allFiles.flatMap(tagsOf))].sort((a, b) => a.localeCompare(b))

    return (
      <section class="home-articles popover-hint">
        <header class="home-articles-header">
          <h1 class="home-articles-title">
            {isIndex ? i18n(cfg.locale).pages.tagContent.tagIndex : `#${tag}`}
          </h1>
        </header>
        {content}
        {isIndex ? (
          tags.map((tag) => (
            <section class="article-year">
              <h2 class="article-year-heading">
                <a href={resolveRelative(slug, `tags/${tag}` as FullSlug)}>#{tag}</a>
              </h2>
              <ArticleList articles={allPagesWithTag(tag)} props={props} showYear showTag={false} />
            </section>
          ))
        ) : (
          <ArticlesByYear articles={allPagesWithTag(tag)} props={props} showTag={false} />
        )}
      </section>
    )
  }

  return TagContent
}) satisfies QuartzComponentConstructor
