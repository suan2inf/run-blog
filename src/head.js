import { getArticle } from './data/articles'
import { SITE_DESCRIPTION, SITE_TITLE } from './site'

export function pageHead(route) {
  if (route.name === 'article') {
    const article = getArticle(route.params.slug)
    if (article) {
      return {
        title: `${article.title} · ${SITE_TITLE}`,
        ogTitle: article.title,
        description: article.summary || SITE_DESCRIPTION,
        type: 'article',
        published: article.date,
        tags: article.tags,
      }
    }
    return { title: `文章不存在 · ${SITE_TITLE}`, description: SITE_DESCRIPTION, noindex: true }
  }

  const pageTitle = route.meta?.title
  return {
    title: pageTitle ? `${pageTitle} · ${SITE_TITLE}` : SITE_TITLE,
    ogTitle: pageTitle || SITE_TITLE,
    description: SITE_DESCRIPTION,
    type: 'website',
    noindex: route.name === 'not-found',
  }
}

export function applyHead(route) {
  const head = pageHead(route)
  document.title = head.title
  setMeta('name', 'description', head.description)
  setMeta('property', 'og:title', head.ogTitle || head.title)
  setMeta('property', 'og:description', head.description)
}

function setMeta(attr, key, content) {
  const tag = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (tag && content) tag.setAttribute('content', content)
}
