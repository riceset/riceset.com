import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { Localized, SiteLang, T } from "./localized"
import style from "./styles/homeProfile.scss"
// @ts-ignore: inline scripts are bundled by Quartz
import script from "./scripts/orgPlus.inline"

// ── Data ───────────────────────────────────────────────────────────────────

// Every section is a list of the same kind of entry: a date in the margin, a title,
// the organization line, and an optional description with follow-up links.
// Text is either one string for every language (names, event titles) or a translation each.
interface Entry {
  date?: Localized
  title: Localized
  org: Localized
  // BCP 47 tags for a title or org not written in English, so CJK picks up its webfont.
  titleLang?: string
  orgLang?: string
  // Co-organizers, shown as a plain "+N" after the org; hover, focus or tap reveals their names.
  orgPlus?: string[]
  detail?: Localized
  // A competition result ("1st Place"): leads the org line, set apart from the quieter detail.
  result?: Localized
  place?: Localized
  description?: Localized
  articleUrl?: string
  // Replaces the linked article's title, for titles too long to show.
  articleLabel?: Localized
  // External follow-ups listed under the description, e.g. a recording or press.
  links?: { label: Localized; url: string }[]
}

interface Language {
  name: Localized
  level: Localized
}

// Year-only dates use the same range separators as month dates.
const years = (...ys: number[]): Localized => {
  const plain = ys.join(" – ")
  const chinese = ys.map((y) => `${y} 年`).join("至 ")
  return { en: plain, zh: chinese }
}

const ongoingSince = (start: Record<SiteLang, string>): Localized => ({
  en: `${start.en} – Present`,
  zh: `${start.zh}至今`,
})

const tokyo: Localized = { en: "Tokyo", zh: "東京" }
const seoul: Localized = { en: "Seoul", zh: "首爾" }

const experience: Entry[] = [
  {
    title: "LINE",
    org: "LY Corporation",
    place: { en: "Fukuoka", zh: "福岡" },
    date: { en: "Aug – Sep 2026", zh: "2026 年 8 月至 9 月" },
    articleUrl: "/LINE-Internship",
    description: {
      en: "Updated LINE’s sticker and emoji settings screens in UIKit for the Liquid Glass redesign and fixed layout issues that appeared in iOS 26, refining the details with designers in English and Japanese. Also prototyped migrating the coin history screen footer from UIKit to SwiftUI.",
      zh: "為了配合 Liquid Glass 改版，我用 UIKit 更新 LINE 的貼圖與表情貼設定畫面，修正 iOS 26 上出現的版面問題，並和設計師用日文及英文討論介面細節。我也做了個原型，試著把代幣紀錄畫面底部的區塊從 UIKit 改寫成 SwiftUI。",
    },
  },
  {
    title: "Eight",
    org: "Sansan",
    place: tokyo,
    date: { en: "Aug – Sep 2026", zh: "2026 年 8 月至 9 月" },
    articleUrl: "/Sansan-Internship",
    description: {
      en: "Built a proof of concept for on-device business card search in Japanese with Apple’s Foundation Models and MeCab, matching natural-language queries to names and companies. At Eight, also revised when its TipKit tips for Eight Premium appear and removed an unneeded toolbar from the Premium screen to give its web page more room, writing the specs for both.",
      zh: "我用 Apple 的 Foundation Models 和 MeCab 做了個概念驗證，測試能否直接在裝置上用日文句子搜尋名片，找出對應的人名和公司。我也調整了 Eight Premium 的 TipKit 提示出現時機，並移除方案介紹頁上多餘的工具列，讓網頁有更多顯示空間。這兩項改動的規格和實作都由我負責。",
    },
  },
  {
    title: { en: "FamilyAlbum", zh: "家家相簿" },
    org: "MIXI",
    place: tokyo,
    date: { en: "Jan – Mar 2026", zh: "2026 年 1 月至 3 月" },
    articleUrl: "/MIXI-Internship",
    description: {
      en: "For FamilyAlbum, I restricted an AI feature that identifies family members in photos and suggests photos for albums to countries where it could legally be offered. I cached country lookup results to avoid repeated API calls and used Swift Testing to cover allowed, blocked, and unknown-country cases. I also replaced PanModal with native iOS sheets after it ran into issues on iOS 26.",
      zh: "我替家家相簿的 AI 照片推薦功能加上了使用限制。這項功能會辨識照片中的家人，再推薦適合放進相簿的照片，只在當地法規允許的國家開放。我把國家查詢結果存到快取，減少重複呼叫 API，並用 Swift Testing 測試三種情況：允許使用、不允許使用，以及無法判定所在國家。PanModal 在 iOS 26 上出現問題後，我也把相關畫面改用 iOS 原生的 sheet。",
    },
  },
]

const readWriteUp: Localized = {
  en: "Read the write-up",
  zh: "閱讀文章",
}

const awards: Entry[] = [
  {
    date: years(2026),
    title: {
      en: "Swift Student Challenge Winner",
      zh: "Swift Student Challenge 獲獎",
    },
    org: { en: "Apple", zh: "Apple" },
    description: {
      en: "Selected for an app that impressed and inspired Apple with its creativity, technical skill, and thoughtful design.",
      zh: "我以祖父的日記為靈感，獨立設計並開發了一款 SwiftUI app，獲選為 2026 年 Swift Student Challenge 的得獎作品。",
    },
    articleUrl: "/Swift-Student-Challenge-2026",
    articleLabel: "Swift Student Challenge",
  },
  {
    date: years(2023),
    title: {
      en: "MEXT Undergraduate Scholarship",
      zh: "MEXT 大學部獎學金",
    },
    org: {
      en: "Ministry of Education of Japan",
      zh: "日本文部科學省",
    },
    description: {
      en: "Awarded through embassy recommendation, covering full tuition, living expenses, and travel for undergraduate studies in Japan.",
      zh: "經日本大使館推薦獲選。獎學金涵蓋赴日就讀大學部期間的全額學費、生活費及往返機票。",
    },
  },
]

const community: Entry[] = [
  {
    date: ongoingSince({
      en: "Nov 2026",
      zh: "2026 年 11 月",
    }),
    title: {
      en: "Frontend Team Member",
      zh: "前端團隊成員",
    },
    org: { en: "GDGoC Waseda University", zh: "早稻田大學 GDGoC" },
    place: tokyo,
    description: {
      en: "Member of the frontend team at Waseda University's Google-supported student developer community.",
      zh: "我是早稻田大學 Google 開發者學生社群（GDGoC）的前端團隊成員。",
    },
  },
  {
    date: {
      en: "Aug 2025 – Feb 2026",
      zh: "2025 年 8 月至 2026 年 2 月",
    },
    title: {
      en: "Google Student Ambassador",
      zh: "Google 學生大使",
    },
    org: { en: "Google Japan", zh: "Google Japan" },
    place: tokyo,
    description: {
      en: "Selected for the program’s first cohort, sharing Google’s AI use cases with my Instagram community of over 1,000 followers.",
      zh: "我入選 Google Japan 首屆學生大使計畫，在 Instagram 上和一千多位追蹤者分享 Google 的 AI 工具可以怎麼用。",
    },
    links: [
      {
        label: {
          en: "Article by Google Gemini",
          zh: "Google Gemini 的介紹文章",
        },
        url: "https://note.com/google_gemini/n/nae4c7e7952f7",
      },
      {
        label: {
          en: "TV news coverage on YouTube",
          zh: "觀看電視新聞報導（YouTube）",
        },
        url: "https://www.youtube.com/watch?v=1IyzO2LOErc",
      },
    ],
  },
]

const hackathons: Entry[] = [
  {
    date: { en: "Dec 2026", zh: "2026 年 12 月" },
    title: "NextGen Hackacase",
    org: { en: "Deloitte", zh: "德勤" },
    result: { en: "1st Place", zh: "第一名" },
    place: tokyo,
  },
  {
    date: { en: "Jun 2026", zh: "2026 年 6 月" },
    title: "Build with OpenAI",
    org: "OpenAI",
    result: {
      en: "Finalist",
      zh: "入圍決賽",
    },
    place: tokyo,
  },
  {
    date: { en: "Jun 2026", zh: "2026 年 6 月" },
    title: "SDGs to Startups",
    org: "Tokyo AI",
    result: { en: "1st Place", zh: "第一名" },
    place: tokyo,
  },
  {
    date: { en: "Apr 2026", zh: "2026 年 4 月" },
    title: "try! Swift Tokyo",
    org: { en: "Mercari", zh: "Mercari" },
    result: { en: "Winner", zh: "獲獎" },
    place: tokyo,
  },
  {
    date: { en: "Sep 2024", zh: "2024 年 9 月" },
    title: "42 Asia 24-Hour",
    org: "SUTD",
    result: { en: "2nd Place", zh: "第二名" },
    place: seoul,
    links: [
      {
        label: {
          en: "Featured by 42 Network",
          zh: "42 Network 的報導",
        },
        url: "https://www.42network.org/blog/42-in-asia-bridging-innovation-and-collaboration-across-borders/",
      },
    ],
  },
]

const talks: Entry[] = [
  {
    date: { en: "Jul 2026", zh: "2026 年 7 月" },
    title: {
      en: "How to Win the Swift Student Challenge",
      zh: "如何在 Swift Student Challenge 獲獎",
    },
    titleLang: "en",
    org: "iPlayground Taiwan",
    place: { en: "Taipei", zh: "臺北" },
    description: {
      en: "A talk on turning a personal story into a winning Swift Playground, covering how to find an idea only you could build, grow SwiftUI skills under real project constraints, and use attention to detail to raise a submission from good to winning.",
      zh: "我分享了如何從自己的故事找到靈感，把它做成在 Swift Student Challenge 獲獎的作品，也談到如何在專案限制下磨練 SwiftUI 技巧，以及如何反覆打磨細節。",
    },
    links: [
      {
        label: {
          en: "Watch the talk on YouTube",
          zh: "在 YouTube 觀看演講",
        },
        url: "https://www.youtube.com/watch?v=t9sC0nL-uTA",
      },
      {
        label: {
          en: "Covered by the LY Corporation Tech Blog",
          zh: "LY Corporation 技術部落格的報導",
        },
        url: "https://techblog.lycorp.co.jp/zh-hant/TWC-2026-iPlayground-Apple-Developer-Conference",
      },
    ],
  },
  {
    date: { en: "Apr 2026", zh: "2026 年 4 月" },
    title: {
      en: "My MEXT Scholarship Experience",
      zh: "我的 MEXT 獎學金與留學經驗",
    },
    org: {
      en: "Ministry of Foreign Affairs of Japan",
      zh: "日本外務省",
    },
    place: { en: "São Paulo", zh: "聖保羅" },
    description: {
      en: "Spoke at a Consulate-General of Japan in São Paulo webinar, sharing my MEXT scholarship experience with prospective students.",
      zh: "我受邀在日本駐聖保羅總領事館的線上講座中，和有意申請 MEXT 獎學金的學生分享赴日留學的經驗。",
    },
  },
  {
    date: { en: "Jan 2024", zh: "2024 年 1 月" },
    title: "The 42 Live Radio Show",
    org: "Innovation Academy",
    orgLang: "en",
    place: seoul,
    description: {
      en: "Joined a cross-campus podcast between Innovation Academy and 42 Tokyo, exchanging perspectives on the 42 Network with Korean students.",
      zh: "我參與了由 Innovation Academy 與 42 Tokyo 合作推出的 Podcast，和韓國學生聊各自對 42 Network 的看法。",
    },
  },
  {
    date: { en: "Apr 2023", zh: "2023 年 4 月" },
    title: {
      en: "Vim in Practice",
      zh: "Vim 實戰",
    },
    org: "Fora da Norma Podcast",
    place: { en: "São Paulo", zh: "聖保羅" },
    description: {
      en: "Produced and presented a Brazilian Portuguese introduction to Vim for Fora da Norma, 42 São Paulo’s podcast.",
      zh: "我為 42 São Paulo 的 Podcast《Fora da Norma》製作了一集 Vim 入門節目，並以巴西葡萄牙語講解。",
    },
  },
]

const education: Entry[] = [
  {
    date: years(2024, 2028),
    title: {
      en: "Tokyo University of Foreign Studies",
      zh: "東京外國語大學",
    },
    org: {
      en: "B.A. Language and Area Studies",
      zh: "語言與區域研究（學士）",
    },
    place: tokyo,
  },
  {
    date: years(2022, 2025),
    title: "École 42",
    org: {
      en: "Computer Software Engineering",
      zh: "軟體工程",
    },
    place: tokyo,
  },
]

const languages: Language[] = [
  {
    name: {
      en: "Portuguese",
      zh: "葡萄牙文",
    },
    level: { en: "Native", zh: "母語" },
  },
  { name: { en: "Japanese", zh: "日文" }, level: "C2" },
  { name: { en: "English", zh: "英文" }, level: "C2" },
  {
    name: { en: "Spanish", zh: "西班牙文" },
    level: "B2",
  },
  {
    name: { en: "Mandarin", zh: "中文" },
    level: "B1",
  },
  { name: { en: "French", zh: "法文" }, level: "A1" },
]

// Request only the glyphs these entries use: a full CJK family is several megabytes.
// Only untranslated strings carry titleLang/orgLang, so .en is the original text.
const allEntries = [...experience, ...awards, ...community, ...hackathons, ...talks, ...education]
const original = (text: Localized) => (typeof text === "string" ? text : text.en)
const cjkFontHref = (family: string, lang: "zh-Hant" | "ko") => {
  const text = allEntries
    .flatMap((entry) => [
      entry.titleLang === lang ? original(entry.title) : "",
      entry.orgLang === lang ? original(entry.org) : "",
    ])
    .join("")
  return `https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(text)}&display=swap`
}

// ── Component ──────────────────────────────────────────────────────────────

const Section = ({ id, title, children }: { id: string; title: Localized; children: any }) => (
  <section class="about-section" aria-labelledby={id}>
    <h2 class="about-section-title" id={id}>
      <T text={title} />
    </h2>
    {children}
  </section>
)

const HomeProfile: QuartzComponent = ({ allFiles }: QuartzComponentProps) => {
  // Label each write-up link with the linked article's own title.
  const articleTitle = (url: string): Localized =>
    allFiles.find((file) => `/${file.slug}` === url)?.frontmatter?.title ?? readWriteUp

  const EntryList = ({ entries }: { entries: Entry[] }) => (
    <ol class="about-entries">
      {entries.map((entry) => (
        <li class="about-entry">
          <p class="about-entry-when">
            {entry.date && (
              <span>
                <T text={entry.date} />
              </span>
            )}
            {entry.place && (
              <span>
                <T text={entry.place} />
              </span>
            )}
          </p>
          <div class="about-entry-body">
            <h3 class="about-entry-title" lang={entry.titleLang}>
              <T text={entry.title} />
            </h3>
            {(entry.org || entry.detail || entry.result) && (
              <p class="about-entry-org" lang={entry.orgLang}>
                {entry.result && (
                  <>
                    <span class="about-entry-result">
                      <T text={entry.result} />
                    </span>
                    {entry.org && (
                      <span class="about-entry-sep" aria-hidden="true">
                        ·
                      </span>
                    )}
                  </>
                )}
                <T text={entry.org} />
                {entry.orgPlus && (
                  <span class="about-entry-plus" role="button">
                    +{entry.orgPlus.length}
                    <span class="about-entry-plus-tip">{entry.orgPlus.join(", ")}</span>
                  </span>
                )}
                {entry.detail && (
                  <>
                    {entry.org && (
                      <span class="about-entry-sep" aria-hidden="true">
                        ·
                      </span>
                    )}
                    <span class="about-entry-detail">
                      <T text={entry.detail} />
                    </span>
                  </>
                )}
              </p>
            )}
            {entry.description && (
              <p class="about-entry-desc">
                <T text={entry.description} />
              </p>
            )}
            {entry.articleUrl && (
              <a class="about-entry-link" href={entry.articleUrl}>
                <span class="about-entry-link-label">
                  <T text={{ en: "Write-up", zh: "閱讀文章" }} />
                </span>
                <T text={entry.articleLabel ?? articleTitle(entry.articleUrl)} />
                <span class="about-arrow" aria-hidden="true">
                  {"⁠ →"}
                </span>
              </a>
            )}
            {entry.links?.map((link) => (
              <a class="about-entry-link" href={link.url} target="_blank" rel="noopener noreferrer">
                <T text={link.label} />
                <span class="about-arrow" aria-hidden="true">
                  {"⁠ ↗"}
                </span>
              </a>
            ))}
          </div>
        </li>
      ))}
    </ol>
  )

  return (
    // data-nosnippet: keep these body sections out of Google search snippets so the
    // snippet falls back to the meta description instead of stitching fragments.
    <div class="home-profile" data-nosnippet>
      <link rel="stylesheet" href={cjkFontHref("Noto+Serif+TC", "zh-Hant")} />
      <link rel="stylesheet" href={cjkFontHref("Noto+Sans+KR", "ko")} />
      <Section id="experience" title={{ en: "Selected Experience", zh: "實習經歷" }}>
        <EntryList entries={experience} />
      </Section>
      <Section
        id="awards"
        title={{
          en: "Awards & Scholarships",
          zh: "獎項與獎學金",
        }}
      >
        <EntryList entries={awards} />
      </Section>
      <Section id="talks" title={{ en: "Talks & Media", zh: "演講與媒體" }}>
        <EntryList entries={talks} />
      </Section>
      <Section
        id="hackathons"
        title={{
          en: "Hackathons",
          zh: "黑客松",
        }}
      >
        <EntryList entries={hackathons} />
      </Section>
      <Section
        id="community"
        title={{
          en: "Community",
          zh: "社群",
        }}
      >
        <EntryList entries={community} />
      </Section>
      <Section id="education" title={{ en: "Education", zh: "學歷" }}>
        <EntryList entries={education} />
      </Section>
      <Section id="languages" title={{ en: "Languages", zh: "語言能力" }}>
        <ul class="about-languages">
          {languages.map((lang) => (
            <li>
              <span class="about-language-name">
                <T text={lang.name} />
              </span>
              <span class="about-language-level">
                <T text={lang.level} />
              </span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  )
}

HomeProfile.css = style
HomeProfile.afterDOMLoaded = script
export default (() => HomeProfile) satisfies QuartzComponentConstructor
