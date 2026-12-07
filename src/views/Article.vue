<template>
  <div class="article-page">
    <template v-if="article">
      <div class="progress-bar" aria-hidden="true">
        <div class="progress-fill" :style="{ width: `${progress}%` }"></div>
      </div>

      <div class="article-layout">
        <article class="article">
          <header class="article-header rise">
            <div class="breadcrumb">
              <router-link to="/blog" class="back-pill">← 文章</router-link>
              <time :datetime="article.date">{{ formatDate(article.date) }}</time>
            </div>

            <h1>{{ article.title }}</h1>

            <div class="article-meta">
              <span class="meta-chip">约 {{ formatCount(article.wordCount) }} 字</span>
              <span class="meta-chip">预计阅读 {{ article.readTime }} 分钟</span>
              <span v-if="article.category" class="meta-chip">{{ article.category }}</span>
            </div>

            <div class="article-tags" v-if="article.tags.length">
              <router-link
                v-for="tag in article.tags"
                :key="tag"
                :to="{ path: '/blog', query: { tag } }"
              >#{{ tag }}</router-link>
            </div>
          </header>

          <div class="markdown-body" ref="contentRef" v-html="html" @click="onContentClick"></div>

          <nav class="prev-next" v-if="prevNext.prev || prevNext.next" aria-label="文章导航">
            <router-link
              v-if="prevNext.prev"
              class="pn-card"
              :to="`/article/${prevNext.prev.slug}`"
              @mouseenter="loadArticleContent(prevNext.prev.slug)"
              @focus="loadArticleContent(prevNext.prev.slug)"
            >
              <span class="pn-label">← 上一篇</span>
              <span class="pn-title">{{ prevNext.prev.title }}</span>
            </router-link>
            <span v-else aria-hidden="true"></span>
            <router-link
              v-if="prevNext.next"
              class="pn-card next"
              :to="`/article/${prevNext.next.slug}`"
              @mouseenter="loadArticleContent(prevNext.next.slug)"
              @focus="loadArticleContent(prevNext.next.slug)"
            >
              <span class="pn-label">下一篇 →</span>
              <span class="pn-title">{{ prevNext.next.title }}</span>
            </router-link>
          </nav>

          <div class="article-footer">
            <router-link to="/blog">← 返回文章列表</router-link>
            <a :href="editUrl" target="_blank" rel="noopener noreferrer">在 GitHub 上编辑此页</a>
          </div>
        </article>

        <aside class="article-toc" v-if="toc.length" aria-label="文章目录">
          <p class="toc-title">目录</p>
          <ArticleToc :items="toc" :activeId="activeId" @navigate="goToHeading" />
        </aside>
      </div>

      <div class="float-actions">
        <button
          v-if="toc.length"
          type="button"
          class="fab toc-fab"
          @click="tocOpen = true"
          aria-label="打开文章目录"
          title="目录"
        >
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <line x1="9" y1="6" x2="20" y2="6" />
            <line x1="9" y1="12" x2="20" y2="12" />
            <line x1="9" y1="18" x2="20" y2="18" />
            <circle cx="4.5" cy="6" r="1.3" fill="currentColor" stroke="none" />
            <circle cx="4.5" cy="12" r="1.3" fill="currentColor" stroke="none" />
            <circle cx="4.5" cy="18" r="1.3" fill="currentColor" stroke="none" />
          </svg>
        </button>
        <button
          type="button"
          class="fab top-fab"
          :class="{ show: showTopFab }"
          @click="scrollToTop"
          aria-label="回到顶部"
          title="回到顶部"
        >
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 19V5" />
            <path d="M5 12l7-7 7 7" />
          </svg>
        </button>
      </div>

      <Teleport to="body" v-if="mounted">
        <div class="toc-overlay" v-if="tocOpen" @click="tocOpen = false"></div>
        <div class="toc-drawer" v-if="tocOpen" role="dialog" aria-modal="true" aria-label="文章目录">
          <div class="toc-drawer-head">
            <span>目录</span>
            <button type="button" class="toc-close" @click="tocOpen = false" aria-label="关闭目录">×</button>
          </div>
          <div class="toc-drawer-body">
            <ArticleToc :items="toc" :activeId="activeId" @navigate="onDrawerNavigate" />
          </div>
        </div>
      </Teleport>

      <ImageLightbox :src="lightbox.src" :alt="lightbox.alt" @close="closeLightbox" />
    </template>

    <div class="container not-found" v-else>
      <h1 class="page-title">文章不存在</h1>
      <p>链接可能打错了，或者文章已经改名。</p>
      <router-link to="/blog">← 全部文章</router-link>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getArticle, getArticleContent, getPrevNext, loadArticleContent } from '../data/articles'
import { copyText, flashFeedback } from '../composables/useClipboard'
import { useReadingProgress } from '../composables/useReadingProgress'
import { formatCount, formatDate } from '../utils/format'
import { REPO_URL } from '../site'
import ArticleToc from '../components/ArticleToc.vue'
import ImageLightbox from '../components/ImageLightbox.vue'
import 'katex/dist/katex.min.css'
import '../styles/prose.css'

const route = useRoute()
const router = useRouter()
const contentRef = ref(null)
const mounted = ref(false)

const article = computed(() => getArticle(route.params.slug))
const prevNext = computed(() => getPrevNext(route.params.slug))
const content = computed(() => getArticleContent(route.params.slug))
const html = computed(() => content.value?.html || '')
const toc = computed(() => content.value?.toc || [])

const editUrl = computed(() => {
  const file = article.value?.file || article.value?.slug || ''
  return `${REPO_URL}/edit/main/content/articles/${encodeURIComponent(file)}.md`
})

const { progress, showTopFab, activeId, recalculate } = useReadingProgress(toc)

function scrollToTop() {
  window.scrollTo({ top: 0 })
}

function goToHeading(id) {
  const el = document.getElementById(id)
  if (!el) return
  router.replace({ query: route.query, hash: `#${id}` })
  el.scrollIntoView({ block: 'start' })
}

const tocOpen = ref(false)

function onDrawerNavigate(id) {
  document.body.style.overflow = ''
  tocOpen.value = false
  goToHeading(id)
}

watch(tocOpen, open => {
  if (typeof document === 'undefined') return
  document.body.style.overflow = open ? 'hidden' : ''
})

const lightbox = reactive({ src: '', alt: '' })

function closeLightbox() {
  lightbox.src = ''
  lightbox.alt = ''
}

function onKeydown(event) {
  if (event.key === 'Escape' && tocOpen.value) tocOpen.value = false
}

watch(
  () => route.params.slug,
  () => {
    tocOpen.value = false
    closeLightbox()
    nextTick(recalculate)
  }
)

onMounted(() => {
  mounted.value = true
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  if (typeof document !== 'undefined') document.body.style.overflow = ''
})

function onContentClick(event) {
  const anchor = event.target.closest?.('.heading-anchor')
  if (anchor) {
    event.preventDefault()
    shareHeading(anchor)
    return
  }

  const copyButton = event.target.closest?.('.code-copy')
  if (copyButton) {
    copyCode(copyButton)
    return
  }

  const img = event.target.closest?.('img.zoomable')
  if (img && img.src) {
    lightbox.src = img.currentSrc || img.src
    lightbox.alt = img.alt || ''
  }
}

async function shareHeading(anchor) {
  const id = anchor.getAttribute('href').slice(1)
  goToHeading(id)
  const resolved = router.resolve({ path: route.path, hash: `#${id}` }).href
  const url = new URL(resolved, location.origin).href
  flashFeedback(anchor, await copyText(url), { ok: '✓', fail: '×', idle: '#' })
}

async function copyCode(button) {
  const block = button.closest('.code-block')
  const code = block?.querySelector('pre code')?.textContent ?? ''
  flashFeedback(button, await copyText(code), { ok: '已复制', fail: '失败', idle: '复制' })
}
</script>

<style scoped>
.article-layout {
  max-width: var(--site-width);
  margin: 0 auto;
  padding: 0 var(--gutter);
}

.article-toc {
  display: none;
}

@media (min-width: 1380px) {
  .article-layout {
    display: grid;
    grid-template-columns: 1fr minmax(0, calc(var(--site-width) - 2 * var(--gutter))) 1fr;
    max-width: none;
  }

  .article {
    grid-column: 2;
    grid-row: 1;
  }

  .article-toc {
    display: block;
    grid-column: 3;
    grid-row: 1;
    position: sticky;
    top: 86px;
    align-self: start;
    margin-top: 196px;
    max-width: 260px;
    max-height: calc(100vh - 114px);
    overflow-y: auto;
    padding: 0 16px 0 32px;
    font-size: 13px;
    line-height: 1.58;
  }
}

.toc-title {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--muted);
  margin-bottom: 10px;
}

.progress-bar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2.5px;
  z-index: 120;
  pointer-events: none;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--accent), var(--accent-soft));
  transition: width 0.08s linear;
}

/* ---------- 文章头卡片 ---------- */
.article-header {
  margin: 32px 0 38px;
  padding: 28px 32px;
  border-radius: var(--radius-lg);
  background: color-mix(in srgb, var(--bg-elevated) 86%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-sm);
}

.breadcrumb {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  font-family: var(--font-mono);
  font-size: 12.5px;
  color: var(--muted);
}

.back-pill {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--muted);
  transition: color 0.15s, border-color 0.15s, background-color 0.15s;
}

.back-pill:hover {
  color: var(--accent);
  border-color: var(--border-accent);
  background: var(--accent-bg);
}

.article-header h1 {
  font-size: 32px;
  font-weight: 780;
  line-height: 1.32;
  letter-spacing: -0.02em;
  color: var(--heading);
}

.article-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.meta-chip {
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--surface);
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.article-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
  font-size: 13px;
}

.article-tags a {
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--accent-bg);
  color: var(--accent);
  transition: opacity 0.15s;
}

.article-tags a:hover {
  opacity: 0.8;
}

/* ---------- 上一篇 / 下一篇 ---------- */
.prev-next {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-top: 64px;
  padding-top: 28px;
  border-top: 1px solid var(--border);
}

.pn-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: 16px 18px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg-elevated);
  box-shadow: var(--shadow-sm);
  transition: transform 0.2s, border-color 0.2s, box-shadow 0.2s;
}

.pn-card:hover {
  transform: translateY(-2px);
  border-color: var(--border-accent);
  box-shadow: var(--shadow-md);
}

.pn-card.next {
  text-align: right;
}

.pn-label {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
}

.pn-title {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.48;
  color: var(--heading);
  transition: color 0.15s;
}

.pn-card:hover .pn-title {
  color: var(--accent);
}

.article-footer {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 28px;
  font-size: 13.5px;
}

.article-footer a {
  color: var(--muted);
  transition: color 0.15s;
}

.article-footer a:hover {
  color: var(--accent);
}

/* ---------- 浮动玻璃按钮 ---------- */
.float-actions {
  position: fixed;
  right: 24px;
  bottom: 28px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  z-index: 90;
}

.fab {
  width: 42px;
  height: 42px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--bg-glass);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  color: var(--muted);
  cursor: pointer;
  box-shadow: var(--shadow-sm);
  transition: color 0.15s, border-color 0.15s, opacity 0.2s, transform 0.2s;
}

.fab:hover {
  color: var(--accent);
  border-color: var(--border-accent);
  transform: translateY(-1px);
}

.top-fab {
  opacity: 0;
  transform: translateY(8px);
  pointer-events: none;
}

.top-fab.show {
  opacity: 1;
  transform: none;
  pointer-events: auto;
}

@media (min-width: 1380px) {
  .toc-fab {
    display: none;
  }
}

/* ---------- 窄屏目录抽屉 ---------- */
.toc-overlay {
  position: fixed;
  inset: 0;
  z-index: 140;
  background: rgba(8, 11, 18, 0.45);
  backdrop-filter: blur(3px);
  animation: toc-fade-in 0.18s ease;
}

.toc-drawer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: min(320px, 85vw);
  z-index: 150;
  display: flex;
  flex-direction: column;
  background: var(--bg-elevated);
  border-left: 1px solid var(--border);
  animation: toc-slide-in 0.2s ease;
}

.toc-drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border);
  font-size: 14.5px;
  font-weight: 600;
  color: var(--heading);
}

.toc-close {
  padding: 0 4px;
  border: none;
  background: none;
  font-size: 24px;
  line-height: 1;
  color: var(--muted);
  cursor: pointer;
}

.toc-close:hover {
  color: var(--heading);
}

.toc-drawer-body {
  overflow-y: auto;
  padding: 16px 20px 28px;
  font-size: 14px;
  line-height: 1.65;
}

@keyframes toc-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes toc-slide-in {
  from { transform: translateX(100%); }
  to { transform: none; }
}

@media (max-width: 640px) {
  .article-header {
    margin: 20px 0 28px;
    padding: 20px 18px;
  }

  .article-header h1 {
    font-size: 24px;
  }

  .prev-next {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .pn-card.next {
    text-align: left;
  }

  .float-actions {
    right: 16px;
    bottom: 20px;
  }
}

.not-found {
  padding-top: 72px;
  color: var(--muted);
}

.not-found p {
  margin: 12px 0 20px;
}

.not-found a {
  color: var(--accent);
}
</style>
