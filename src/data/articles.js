import { computed, ref } from 'vue'
import manifest from 'virtual:articles-manifest'
import { toSlug } from './text-utils'

/**
 * 数据层：元数据随主包走，正文按篇懒加载，全文搜索索引按需加载。
 */

const FILE_LOADERS = Object.fromEntries(
  Object.entries(
    import.meta.glob('../../content/articles/*.md', { query: '?article', import: 'default' })
  ).map(([path, loader]) => [toSlug(path), loader])
)

const contentCache = new Map()

export const allArticles = computed(() =>
  [...manifest].sort((a, b) => {
    if (a.date === b.date) return a.slug.localeCompare(b.slug)
    return a.date < b.date ? 1 : -1
  })
)

export const siteStats = computed(() => ({
  count: allArticles.value.length,
  totalWords: allArticles.value.reduce((sum, a) => sum + (Number(a.wordCount) || 0), 0),
}))

export function getArticles(limit) {
  return typeof limit === 'number' ? allArticles.value.slice(0, limit) : allArticles.value
}

export function getArticle(slug) {
  return allArticles.value.find(article => article.slug === slug) || null
}

export async function loadArticleContent(slug) {
  if (contentCache.has(slug)) return contentCache.get(slug)
  const meta = getArticle(slug)
  const loader = FILE_LOADERS[meta?.file || slug]
  if (!loader) return null
  const content = await loader()
  contentCache.set(slug, content)
  return content
}

export function getArticleContent(slug) {
  return contentCache.get(slug) || null
}

export function getPrevNext(slug) {
  const list = allArticles.value
  const index = list.findIndex(article => article.slug === slug)
  if (index === -1) return { prev: null, next: null }
  return {
    prev: index > 0 ? list[index - 1] : null,
    next: index < list.length - 1 ? list[index + 1] : null,
  }
}

export const allTags = computed(() => {
  const counts = new Map()
  for (const article of allArticles.value) {
    for (const tag of article.tags) {
      counts.set(tag, (counts.get(tag) || 0) + 1)
    }
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
})

/* ---------- 全文搜索（支持空格多词 AND 匹配 + 命中上下文摘录） ---------- */
export const fullTextReady = ref(false)
let searchIndex = {}
let fullTextLoading = null

export function ensureFullTextIndex() {
  if (fullTextReady.value) return Promise.resolve()
  fullTextLoading ||= import('virtual:search-index').then(module => {
    searchIndex = module.default
    fullTextReady.value = true
  })
  return fullTextLoading
}

export function tokenizeQuery(keyword) {
  return String(keyword || '')
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
}

export function searchArticles(keyword) {
  const terms = tokenizeQuery(keyword)
  if (!terms.length) return allArticles.value

  return allArticles.value.filter(article => {
    const fields = [article.title, article.summary, article.category, article.tags.join(' ')]
    if (fullTextReady.value) fields.push(searchIndex[article.slug] || '')
    const haystack = fields.join('\n').toLowerCase()
    return terms.every(term => haystack.includes(term))
  })
}

/**
 * 提取正文中命中关键词的上下文片段（用于搜索结果展示）。
 * 若标题/摘要已直接命中则优先返回 null（避免重复），仅当正文命中时给出摘录。
 */
export function getSearchSnippet(slug, keyword) {
  if (!fullTextReady.value) return null
  const terms = tokenizeQuery(keyword)
  if (!terms.length) return null

  const body = String(searchIndex[slug] || '').replace(/\s+/g, ' ').trim()
  if (!body) return null
  const lower = body.toLowerCase()

  let hitIndex = -1
  for (const term of terms) {
    const idx = lower.indexOf(term)
    if (idx !== -1 && (hitIndex === -1 || idx < hitIndex)) {
      hitIndex = idx
    }
  }
  if (hitIndex === -1) return null

  const radiusBefore = 32
  const radiusAfter = 78
  const start = Math.max(0, hitIndex - radiusBefore)
  const end = Math.min(body.length, hitIndex + radiusAfter)
  const prefix = start > 0 ? '…' : ''
  const suffix = end < body.length ? '…' : ''
  return `${prefix}${body.slice(start, end)}${suffix}`
}
