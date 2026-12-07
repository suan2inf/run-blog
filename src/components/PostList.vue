<template>
  <div class="post-list">
    <section v-for="group in groups" :key="group.year" class="year-group">
      <div class="year-head">
        <h2 class="year">{{ group.year }}</h2>
        <span class="year-line" aria-hidden="true"></span>
        <span class="year-count">{{ group.articles.length }} 篇</span>
      </div>

      <ul class="rows">
        <li v-for="article in group.articles" :key="article.slug">
          <router-link
            class="post-row"
            :to="`/article/${article.slug}`"
            @mouseenter="preload(article.slug)"
            @focus="preload(article.slug)"
          >
            <div class="row-date">
              <time :datetime="article.date">{{ monthDay(article.date) }}</time>
            </div>

            <div class="row-body">
              <div class="row-top">
                <span class="row-title">
                  <template v-for="(part, idx) in splitHighlight(article.title)" :key="idx">
                    <mark v-if="part.hit">{{ part.text }}</mark>
                    <template v-else>{{ part.text }}</template>
                  </template>
                </span>
                <span class="row-meta">
                  <span>{{ article.readTime }} min</span>
                  <span aria-hidden="true">·</span>
                  <span>{{ formatCount(article.wordCount) }} 字</span>
                </span>
              </div>

              <p class="row-summary" v-if="showSummary && summaryFor(article)">
                <template v-for="(part, idx) in splitHighlight(summaryFor(article))" :key="idx">
                  <mark v-if="part.hit">{{ part.text }}</mark>
                  <template v-else>{{ part.text }}</template>
                </template>
              </p>

              <div class="row-tags" v-if="article.tags.length">
                <span v-for="tag in article.tags" :key="tag" class="row-tag">#{{ tag }}</span>
              </div>
            </div>

            <span class="row-arrow" aria-hidden="true">→</span>
          </router-link>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { getSearchSnippet, loadArticleContent, tokenizeQuery } from '../data/articles'
import { formatCount } from '../utils/format'

const props = defineProps({
  articles: { type: Array, required: true },
  showSummary: { type: Boolean, default: true },
  highlightQuery: { type: String, default: '' },
})

const groups = computed(() => {
  const result = []
  for (const article of props.articles) {
    const year = String(article.date).slice(0, 4) || '未注明日期'
    const last = result[result.length - 1]
    if (last?.year === year) last.articles.push(article)
    else result.push({ year, articles: [article] })
  }
  return result
})

const terms = computed(() => tokenizeQuery(props.highlightQuery))

function monthDay(date) {
  return String(date).slice(5, 10)
}

function preload(slug) {
  loadArticleContent(slug)
}

function summaryFor(article) {
  if (terms.value.length) {
    const titleAndSummary = `${article.title}\n${article.summary || ''}`.toLowerCase()
    const matchedInMeta = terms.value.every(t => titleAndSummary.includes(t))
    if (!matchedInMeta) {
      const snippet = getSearchSnippet(article.slug, props.highlightQuery)
      if (snippet) return snippet
    }
  }
  return article.summary || ''
}

function splitHighlight(text) {
  const str = String(text || '')
  if (!terms.value.length || !str) return [{ text: str, hit: false }]
  const escaped = terms.value.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi')
  return str
    .split(regex)
    .filter(Boolean)
    .map(chunk => ({
      text: chunk,
      hit: terms.value.includes(chunk.toLowerCase()),
    }))
}
</script>

<style scoped>
.year-group + .year-group {
  margin-top: 32px;
}

.year-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
}

.year {
  font-family: var(--font-mono);
  font-size: 13.5px;
  font-weight: 650;
  color: var(--accent);
  font-variant-numeric: tabular-nums;
}

.year-line {
  flex: 1;
  height: 1px;
  background: var(--border);
}

.year-count {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.rows {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.post-row {
  display: grid;
  grid-template-columns: 68px minmax(0, 1fr) 20px;
  align-items: start;
  column-gap: 18px;
  padding: 18px 20px;
  border-radius: var(--radius);
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-sm);
  transition: transform 0.2s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s, box-shadow 0.2s;
}

.post-row:hover {
  transform: translateY(-2px);
  border-color: var(--border-accent);
  box-shadow: var(--shadow-md);
}

.row-date {
  padding-top: 3px;
}

time {
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.row-body {
  min-width: 0;
}

.row-top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
}

.row-title {
  font-size: 17px;
  font-weight: 650;
  line-height: 1.45;
  color: var(--heading);
  transition: color 0.15s;
}

.post-row:hover .row-title {
  color: var(--accent);
}

.row-meta {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.row-summary {
  margin-top: 7px;
  font-size: 14px;
  line-height: 1.68;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.row-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.row-tag {
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--surface);
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--muted);
}

.row-arrow {
  padding-top: 3px;
  font-size: 15px;
  color: var(--muted);
  opacity: 0.45;
  transition: transform 0.2s, opacity 0.2s, color 0.2s;
}

.post-row:hover .row-arrow {
  color: var(--accent);
  opacity: 1;
  transform: translateX(3px);
}

mark {
  background: var(--mark-bg);
  color: var(--mark-text);
  padding: 0 3px;
  border-radius: 3px;
}

@media (max-width: 640px) {
  .post-row {
    grid-template-columns: 1fr;
    gap: 5px;
    padding: 15px 16px;
  }

  .row-date {
    padding-top: 0;
  }

  .row-top {
    flex-direction: column;
    gap: 4px;
  }

  .row-title {
    font-size: 16px;
  }

  .row-arrow {
    display: none;
  }
}
</style>
