<template>
  <div class="container blog">
    <div class="blog-head rise">
      <div class="title-group">
        <h1 class="page-title">文章</h1>
        <span class="blog-stats" v-if="siteStats.count">
          {{ siteStats.count }} 篇 · 约 {{ formatCount(siteStats.totalWords) }} 字
        </span>
      </div>

      <div class="search-box">
        <svg class="search-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          ref="searchInputRef"
          v-model="query"
          type="search"
          placeholder="搜索标题与正文（支持空格多词）"
          aria-label="搜索文章"
          @keyup.enter="commitSearch(true)"
        />
        <button
          v-if="query"
          type="button"
          class="search-clear"
          @click="clearQuery"
          aria-label="清空搜索"
        >×</button>
        <kbd v-else class="search-kbd" aria-hidden="true">/</kbd>
      </div>
    </div>

    <div class="tag-row rise" v-if="allTags.length" role="group" aria-label="按标签筛选">
      <button
        type="button"
        class="tag"
        :class="{ on: !activeTag }"
        :aria-pressed="!activeTag"
        @click="setTag('')"
      >全部</button>
      <button
        v-for="tag in allTags"
        :key="tag.name"
        type="button"
        class="tag"
        :class="{ on: activeTag === tag.name }"
        :aria-pressed="activeTag === tag.name"
        @click="setTag(tag.name)"
      >{{ tag.name }}<span class="tag-count">{{ tag.count }}</span></button>
    </div>

    <p class="summary-line" v-if="searchQuery || activeTag" aria-live="polite">
      <template v-if="searchQuery">搜索「{{ searchQuery }}」</template>
      <template v-if="searchQuery && activeTag"> · </template>
      <template v-if="activeTag">标签「{{ activeTag }}」</template>
      ，找到 {{ matched.length }} 篇
      <button type="button" class="clear-btn" @click="clearFilters">清除筛选</button>
    </p>

    <div class="list-wrap rise rise-delay-1">
      <PostList v-if="matched.length" :articles="matched" :highlightQuery="searchQuery" />
      <p class="empty" v-else>{{ searchQuery || activeTag ? '没有匹配的文章，换个关键词试试。' : '还没有文章。' }}</p>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  allTags,
  ensureFullTextIndex,
  fullTextReady,
  searchArticles,
  siteStats,
} from '../data/articles'
import { useHydrated } from '../composables/useHydrated'
import { formatCount } from '../utils/format'
import PostList from '../components/PostList.vue'

const route = useRoute()
const router = useRouter()
const searchInputRef = ref(null)

const hydrated = useHydrated()
const urlQuery = computed(() => (hydrated.value ? route.query : {}))

const searchQuery = computed(() => (typeof urlQuery.value.q === 'string' ? urlQuery.value.q : ''))
const activeTag = computed(() => (typeof urlQuery.value.tag === 'string' ? urlQuery.value.tag : ''))
const query = ref(searchQuery.value)

function onGlobalKeydown(event) {
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return
  const tag = document.activeElement?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA') return
  event.preventDefault()
  searchInputRef.value?.focus()
}

onMounted(() => window.addEventListener('keydown', onGlobalKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onGlobalKeydown))

watch(
  searchQuery,
  q => {
    if (q && !fullTextReady.value) ensureFullTextIndex()
  },
  { immediate: true }
)

const matched = computed(() => {
  let list = searchArticles(searchQuery.value)
  if (activeTag.value) {
    list = list.filter(article => article.tags.includes(activeTag.value))
  }
  return list
})

let searchTimer = null
watch(query, () => commitSearch(false))

function commitSearch(immediate) {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(
    () => {
      const q = query.value.trim()
      if (q === searchQuery.value) return
      const next = { ...route.query }
      if (q) next.q = q
      else delete next.q
      router.replace({ path: '/blog', query: next })
    },
    immediate ? 0 : 220
  )
}

watch(searchQuery, q => {
  if (q !== query.value.trim()) query.value = q
})

function setTag(tag) {
  const next = { ...route.query }
  if (tag) next.tag = tag
  else delete next.tag
  router.push({ path: '/blog', query: next })
}

function clearQuery() {
  query.value = ''
  commitSearch(true)
  searchInputRef.value?.focus()
}

function clearFilters() {
  query.value = ''
  router.push({ path: '/blog' })
}
</script>

<style scoped>
.blog {
  padding-top: 40px;
}

.blog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
}

.title-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.blog-stats {
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
  font-family: var(--font-mono);
  font-size: 12.5px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.search-box {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 12px;
  color: var(--muted);
  pointer-events: none;
}

.search-box input {
  width: 300px;
  padding: 9px 36px 9px 36px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--bg-elevated);
  color: var(--text);
  font: inherit;
  font-size: 14px;
  outline: none;
  box-shadow: var(--shadow-sm);
  transition: border-color 0.15s, box-shadow 0.15s;
}

.search-box input::placeholder {
  color: var(--muted);
  opacity: 0.85;
}

.search-box input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-bg);
}

.search-box input::-webkit-search-cancel-button {
  -webkit-appearance: none;
}

.search-clear {
  position: absolute;
  right: 9px;
  width: 22px;
  height: 22px;
  border: none;
  border-radius: 6px;
  background: none;
  color: var(--muted);
  font-size: 17px;
  line-height: 1;
  cursor: pointer;
}

.search-clear:hover {
  color: var(--heading);
  background: var(--surface);
}

.search-kbd {
  position: absolute;
  right: 10px;
  font-family: var(--font-mono);
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--muted);
  border: 1px solid var(--border);
  border-radius: 5px;
  padding: 0 6px;
  pointer-events: none;
}

.search-box input:focus ~ .search-kbd {
  opacity: 0;
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 22px;
}

.tag {
  padding: 5px 12px;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--bg-elevated);
  color: var(--muted);
  font-size: 13.5px;
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s, background-color 0.15s;
}

.tag:hover {
  color: var(--heading);
  border-color: var(--border-strong);
  background: var(--surface);
}

.tag.on {
  color: var(--accent);
  border-color: var(--border-accent);
  background: var(--accent-bg);
}

.tag-count {
  margin-left: 5px;
  font-family: var(--font-mono);
  font-size: 11.5px;
  opacity: 0.72;
  font-variant-numeric: tabular-nums;
}

.summary-line {
  margin-top: 18px;
  padding: 10px 16px;
  border-radius: 10px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  font-size: 13.5px;
  color: var(--muted);
}

.clear-btn {
  margin-left: 10px;
  border: none;
  background: none;
  color: var(--accent);
  font-size: 13.5px;
  font-weight: 500;
  cursor: pointer;
}

.clear-btn:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.list-wrap {
  margin-top: 28px;
}

.empty {
  padding: 48px 0;
  color: var(--muted);
}

@media (max-width: 640px) {
  .blog {
    padding-top: 26px;
  }

  .search-box,
  .search-box input {
    width: 100%;
  }

  .search-kbd {
    display: none;
  }
}
</style>
