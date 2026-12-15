import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { DocTitle, Localized, SiteLang, T, localizedAttrs } from "./localized"
import style from "./styles/homeProjects.scss"

// ── Data ───────────────────────────────────────────────────────────────────

// To add a product, append a Project below. Every field except id, name, year and
// description is optional, and nothing is rendered for a field that is left out.
interface Screenshot {
  src: string
  // A dark-mode variant; without one the same image is used in both themes.
  srcDark?: string
  alt: Record<SiteLang, string>
  width: number
  height: number
}

interface Project {
  // The anchor, so other pages can link to /projects#id.
  id: string
  name: string
  icon?: { src: string; srcDark?: string }
  year: Localized
  // Only for products that are not simply finished, e.g. "In development".
  status?: Localized
  description: Localized
  awards?: Localized[]
  screenshots?: Screenshot[]
  websiteUrl?: string
  appStoreUrl?: string
  githubUrl?: string
  // A write-up on this site. The label defaults to the article's own title.
  caseStudy?: { url: string; label?: Localized }
}

// Placeholders until the final icons and screenshots exist; swap the paths to replace them.
const placeholderIcon = {
  src: "/static/projects/placeholder-icon.svg",
  srcDark: "/static/projects/placeholder-icon-dark.svg",
}
const placeholderScreens = (alt: Record<SiteLang, string>): Screenshot[] =>
  [1, 2, 3].map(() => ({
    src: "/static/projects/placeholder-screen.svg",
    srcDark: "/static/projects/placeholder-screen-dark.svg",
    alt,
    width: 270,
    height: 585,
  }))
const placeholderAlt: Record<SiteLang, string> = {
  en: "Placeholder for an app screenshot",
  zh: "App 截圖的預留位置",
}

const projects: Project[] = [
  {
    id: "diary",
    name: "Diary",
    icon: placeholderIcon,
    year: "2026",
    description: {
      en: "A three-minute SwiftUI experience inspired by my grandfather’s diaries. It follows his journey from Japan to Brazil and explores how Japanese characters changed from kyūjitai to shinjitai.",
      zh: "一段約三分鐘的 SwiftUI 互動體驗，靈感來自祖父的日記。內容跟著他從日本前往巴西的旅程，探索日文漢字如何從舊字體演變為新字體。",
    },
    awards: [
      {
        en: "Apple Swift Student Challenge 2026 Winner",
        zh: "Apple Swift Student Challenge 2026 得獎者",
      },
    ],
    screenshots: placeholderScreens(placeholderAlt),
    caseStudy: {
      url: "/Swift-Student-Challenge-2026",
      label: "Swift Student Challenge",
    },
  },
  {
    id: "tabekiri",
    name: "Tabekiri",
    icon: placeholderIcon,
    year: "2026",
    status: { en: "In development", zh: "開發中" },
    description: {
      en: "A food waste reduction platform that helps restaurants and customers make more intentional ordering decisions through intelligent digital menus, customizable portions, and native iOS experiences. It uses AI-powered menu digitization and App Clips to reduce friction for restaurants and customers.",
      zh: "一個減少食物浪費的平台，透過智慧數位菜單、可自訂的份量與原生 iOS 體驗，幫助餐廳與顧客更用心地做出點餐決定。產品運用 AI 菜單數位化與 App Clip，降低餐廳與顧客的使用門檻。",
    },
    awards: [
      {
        en: "1st Place — Deloitte NextGen Hackacase",
        zh: "Deloitte NextGen Hackacase 第一名",
      },
    ],
    screenshots: placeholderScreens(placeholderAlt),
  },
]

const projectsTitle: Record<SiteLang, string> = {
  en: "Projects",
  zh: "作品",
}

// ── Component ──────────────────────────────────────────────────────────────

const HomeProjects: QuartzComponent = ({ allFiles }: QuartzComponentProps) => {
  const articleTitle = (url: string): Localized =>
    allFiles.find((file) => `/${file.slug}` === url)?.frontmatter?.title ?? {
      en: "Read the write-up",
      zh: "閱讀文章",
    }

  const Arrow = ({ external }: { external?: boolean }) => (
    <span class="project-arrow" aria-hidden="true">
      {external ? "⁠ ↗" : "⁠ →"}
    </span>
  )

  return (
    <section class="home-projects" aria-labelledby="home-projects-title">
      <h1 class="home-projects-title" id="home-projects-title">
        <T text={projectsTitle} />
      </h1>
      <DocTitle text={projectsTitle} />

      <ol class="projects">
        {projects.map((project) => (
          <li class="project" id={project.id}>
            <header class="project-header">
              {project.icon && (
                <span class="project-icon">
                  <img
                    class="project-icon-light"
                    src={project.icon.src}
                    alt=""
                    width="64"
                    height="64"
                    decoding="async"
                  />
                  {project.icon.srcDark && (
                    <img
                      class="project-icon-dark"
                      src={project.icon.srcDark}
                      alt=""
                      width="64"
                      height="64"
                      decoding="async"
                    />
                  )}
                </span>
              )}
              <div class="project-heading">
                <h2 class="project-name">{project.name}</h2>
                <p class="project-meta">
                  <span>
                    <T text={project.year} />
                  </span>
                  {project.status && (
                    <>
                      <span class="project-sep" aria-hidden="true">
                        ·
                      </span>
                      <span>
                        <T text={project.status} />
                      </span>
                    </>
                  )}
                </p>
              </div>
            </header>

            <p class="project-desc">
              <T text={project.description} />
            </p>

            {project.awards?.map((award) => (
              <p class="project-award">
                <T text={award} />
              </p>
            ))}

            {(project.caseStudy ||
              project.websiteUrl ||
              project.appStoreUrl ||
              project.githubUrl) && (
              <div class="project-links">
                {project.caseStudy && (
                  <a class="project-link" href={project.caseStudy.url}>
                    <span class="project-link-label">
                      <T text={{ en: "Write-up", zh: "文章" }} />
                    </span>
                    <T text={project.caseStudy.label ?? articleTitle(project.caseStudy.url)} />
                    <Arrow />
                  </a>
                )}
                {project.websiteUrl && (
                  <a
                    class="project-link"
                    href={project.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <T text={{ en: "Website", zh: "網站" }} />
                    <Arrow external />
                  </a>
                )}
                {project.appStoreUrl && (
                  <a
                    class="project-link"
                    href={project.appStoreUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    App Store
                    <Arrow external />
                  </a>
                )}
                {project.githubUrl && (
                  <a
                    class="project-link"
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    GitHub
                    <Arrow external />
                  </a>
                )}
              </div>
            )}

            {project.screenshots && project.screenshots.length > 0 && (
              // A scrollable region must be focusable so keyboard users can scroll it.
              <div
                class="project-screens"
                role="group"
                tabIndex={0}
                {...localizedAttrs({
                  "aria-label": {
                    en: `${project.name} screenshots`,
                    zh: `${project.name} 截圖`,
                  },
                })}
              >
                {project.screenshots.map((shot) => (
                  <figure
                    class="project-screen"
                    style={`aspect-ratio: ${shot.width} / ${shot.height}`}
                  >
                    <img
                      class="project-screen-light"
                      src={shot.src}
                      {...localizedAttrs({ alt: shot.alt })}
                      width={shot.width}
                      height={shot.height}
                      loading="lazy"
                      decoding="async"
                    />
                    {shot.srcDark && (
                      <img
                        class="project-screen-dark"
                        src={shot.srcDark}
                        alt=""
                        width={shot.width}
                        height={shot.height}
                        loading="lazy"
                        decoding="async"
                      />
                    )}
                  </figure>
                ))}
              </div>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}

HomeProjects.css = style
export default (() => HomeProjects) satisfies QuartzComponentConstructor
