import { renderToString } from 'vue/server-renderer'
import { createApp } from './app'
import { allArticles } from './data/articles'
import { pageHead } from './head'

export async function render(url) {
  const { app, router } = createApp({ hydrate: true })
  await router.push(url)
  await router.isReady()

  const html = await renderToString(app)
  const route = router.currentRoute.value
  return { html, head: pageHead(route), route: { name: route.name, params: { ...route.params } } }
}

export function prerenderRoutes() {
  return [
    '/',
    '/blog',
    '/about',
    ...allArticles.value.map(article => ({
      path: `/article/${article.slug}`,
      file: article.file || article.slug,
    })),
  ]
}

export const base = import.meta.env.BASE_URL
