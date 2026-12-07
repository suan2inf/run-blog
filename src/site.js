/**
 * 站点级常量。前端（head 管理）和构建插件（sitemap / feed / 预渲染）共用，
 * 所以这里只能是纯数据，别 import Vue 或浏览器 API。
 */
export const SITE_ORIGIN = 'https://suan2inf.github.io'

export const SITE_TITLE = 'Suan2INF 的博客'

export const SITE_DESCRIPTION =
  '数学专业本科生的个人博客：操作系统、体系结构、嵌入式、AI Infra、数学与强化学习的探索和实验记录。'

export const REPO_URL = 'https://github.com/suan2inf/run-blog'

/* ---------- 个人信息（首页、关于页、页脚共用） ---------- */
export const AUTHOR = 'Suan2INF'

export const GITHUB_URL = 'https://github.com/suan2inf'

/** 首页名字下面的两句歌词，每一项一行 */
export const TAGLINE = [
  'You’d better know where you’re going',
  'You’re a wanderer just like me',
]

/** 自我介绍（首页显示） */
export const INTRO =
  '数学专业本科生，喜欢折腾计算机和人工智能。' +
  '目前关注操作系统、计算机体系结构、嵌入式系统与 AI Infra，也对数学本身和强化学习很感兴趣。' +
  '比起做什么了不得的大事，我更喜欢单纯地探索与实验，并诚实地记录下来。'

/** 首页与关于页方向标签 */
export const FOCUS_TAGS = ['数学', 'OS & 体系结构', '嵌入式', 'AI Infra & RL']

/** base 形如 '/run-blog/'，拼出带结尾斜杠的站点根地址。 */
export function siteUrlFor(base) {
  const path = `/${String(base || '/').replace(/^\/+|\/+$/g, '')}/`.replace(/\/+/g, '/')
  return `${SITE_ORIGIN}${path}`
}
