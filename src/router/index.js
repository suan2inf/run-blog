import { START_LOCATION, createMemoryHistory, createRouter, createWebHistory } from 'vue-router'
import Home from '../views/Home.vue'
import Blog from '../views/Blog.vue'
import Article from '../views/Article.vue'
import About from '../views/About.vue'
import NotFound from '../views/NotFound.vue'
import { getArticle, loadArticleContent } from '../data/articles'
import { applyHead } from '../head'

const routes = [
  { path: '/', name: 'home', component: Home },
  { path: '/blog', name: 'blog', component: Blog, meta: { title: '文章' } },
  { path: '/article/:slug', name: 'article', component: Article },
  { path: '/about', name: 'about', component: About, meta: { title: '关于' } },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFound, meta: { title: '页面不存在' } },
]

function resolveHashElement(hash) {
  if (!hash || !hash.startsWith('#')) return null
  const raw = hash.slice(1)
  let decoded = raw
  try {
    decoded = decodeURIComponent(raw)
  } catch {
    /* keep raw */
  }
  return document.getElementById(decoded) || document.getElementById(raw)
}

export function createAppRouter() {
  const base = import.meta.env.BASE_URL
  const router = createRouter({
    history: import.meta.env.SSR ? createMemoryHistory(base) : createWebHistory(base),
    routes,
    scrollBehavior(to, from, savedPosition) {
      if (savedPosition) return savedPosition
      if (to.path === from.path && to.name === 'article') return false
      if (to.hash) {
        const target = resolveHashElement(to.hash)
        if (target) {
          return { el: target, top: 84, behavior: from === START_LOCATION ? 'instant' : undefined }
        }
      }
      return { top: 0 }
    },
  })

  router.beforeResolve(async to => {
    if (to.name !== 'article' || !getArticle(to.params.slug)) return
    try {
      await loadArticleContent(to.params.slug)
    } catch (error) {
      if (import.meta.env.SSR) throw error
      window.location.assign(router.resolve(to).href)
      return false
    }
  })

  if (!import.meta.env.SSR) {
    router.afterEach(to => applyHead(to))
  }

  return router
}
