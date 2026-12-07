<template>
  <div class="container home">
    <!-- 首屏名片舞台：柔和玻璃浮层 + 蓝玫瑰头像光晕 -->
    <section class="hero-card rise" aria-label="个人简介">
      <div class="hero-content">
        <div class="focus-row">
          <span v-for="item in FOCUS_TAGS" :key="item" class="focus-chip">
            <span class="focus-dot" aria-hidden="true"></span>
            {{ item }}
          </span>
        </div>

        <h1 class="hero-name">{{ AUTHOR }}</h1>

        <blockquote class="hero-tagline">
          <span v-for="line in TAGLINE" :key="line">{{ line }}</span>
        </blockquote>

        <p class="hero-intro">{{ INTRO }}</p>

        <div class="hero-actions">
          <router-link to="/blog" class="btn-primary">
            开始阅读
            <span aria-hidden="true">→</span>
          </router-link>
          <a class="btn-ghost" :href="GITHUB_URL" target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z" /></svg>
            GitHub
          </a>
          <a class="btn-ghost" :href="feedUrl" target="_blank" rel="noopener">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 11a9 9 0 0 1 9 9" /><path d="M4 4a16 16 0 0 1 16 16" /><circle cx="5" cy="19" r="1.2" fill="currentColor" /></svg>
            RSS
          </a>
        </div>
      </div>

      <div class="hero-visual">
        <div class="avatar-stage">
          <div class="avatar-halo" aria-hidden="true"></div>
          <div class="avatar-frame">
            <img
              class="avatar"
              :src="avatarUrl"
              width="184"
              height="184"
              alt="Suan2INF 的头像"
              decoding="async"
            />
          </div>
        </div>

        <div class="mini-stats" v-if="siteStats.count">
          <div class="stat-item">
            <span class="stat-val">{{ siteStats.count }}</span>
            <span class="stat-label">篇笔记</span>
          </div>
          <span class="stat-sep" aria-hidden="true"></span>
          <div class="stat-item">
            <span class="stat-val">{{ formatCount(siteStats.totalWords) }}</span>
            <span class="stat-label">总字数</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 最近笔记：精致双栏卡片网格 -->
    <section class="recent rise rise-delay-1" aria-labelledby="recent-title">
      <div class="section-head">
        <div class="section-title-group">
          <h2 id="recent-title">最近笔记</h2>
          <span class="section-sub">Latest Notes</span>
        </div>
        <router-link to="/blog" class="all-link">
          查看全部 {{ siteStats.count }} 篇
          <span aria-hidden="true">→</span>
        </router-link>
      </div>

      <div class="post-grid" v-if="recent.length">
        <router-link
          v-for="(article, idx) in recent"
          :key="article.slug"
          :to="`/article/${article.slug}`"
          class="post-card"
          @mouseenter="loadArticleContent(article.slug)"
          @focus="loadArticleContent(article.slug)"
        >
          <div class="card-top">
            <time :datetime="article.date">{{ article.date }}</time>
            <span v-if="idx === 0" class="badge-new">NEW</span>
            <span v-else class="card-read">{{ article.readTime }} min</span>
          </div>

          <h3 class="card-title">{{ article.title }}</h3>

          <p class="card-summary" v-if="article.summary">{{ article.summary }}</p>

          <div class="card-foot">
            <span class="card-words">约 {{ formatCount(article.wordCount) }} 字 · {{ article.readTime }} 分钟</span>
            <span class="card-more">阅读 <span class="arrow" aria-hidden="true">→</span></span>
          </div>
        </router-link>
      </div>

      <p class="empty" v-else>还没有文章。</p>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { allArticles, loadArticleContent, siteStats } from '../data/articles'
import { formatCount } from '../utils/format'
import { AUTHOR, FOCUS_TAGS, GITHUB_URL, INTRO, TAGLINE } from '../site'

const RECENT_COUNT = 6
const recent = computed(() => allArticles.value.slice(0, RECENT_COUNT))

const avatarUrl = `${import.meta.env.BASE_URL}avatar.webp`
const feedUrl = `${import.meta.env.BASE_URL}feed.xml`
</script>

<style scoped>
.home {
  padding-top: 34px;
}

/* ---------- Hero 玻璃名片舞台 ---------- */
.hero-card {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 220px;
  align-items: center;
  gap: 44px;
  padding: 40px 42px;
  border-radius: 22px;
  background: color-mix(in srgb, var(--bg-elevated) 86%, transparent);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-sm);
}

.focus-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}

.focus-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 11px;
  border-radius: 999px;
  background: var(--accent-bg);
  border: 1px solid color-mix(in srgb, var(--accent) 22%, transparent);
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--accent);
}

.focus-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
}

.hero-name {
  font-size: 40px;
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.025em;
  color: var(--heading);
  background: linear-gradient(120deg, var(--heading) 45%, var(--accent) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.hero-tagline {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 18px;
  padding: 2px 0 2px 18px;
  font-family: var(--font-serif-italic);
  font-style: italic;
  font-weight: 600;
  font-size: 23px;
  line-height: 1.42;
  letter-spacing: 0.02em;
  color: var(--accent);
}

.hero-tagline::before {
  content: '';
  position: absolute;
  left: 0;
  top: 4px;
  bottom: 4px;
  width: 2.5px;
  border-radius: 999px;
  background: linear-gradient(180deg, var(--accent) 0%, var(--gold) 100%);
}

.hero-tagline span {
  display: inline-block;
  width: fit-content;
  background: linear-gradient(110deg, var(--accent) 0%, var(--heading) 58%, var(--gold) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

[data-theme='dark'] .hero-tagline span {
  background: linear-gradient(110deg, #b8d5f7 0%, #e8eef8 52%, var(--gold) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.hero-intro {
  margin-top: 18px;
  max-width: 39em;
  font-size: 15.5px;
  line-height: 1.85;
  color: var(--text);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 26px;
}

.btn-primary {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 9px 18px;
  border-radius: 10px;
  background: var(--accent);
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  box-shadow: 0 4px 14px color-mix(in srgb, var(--accent) 32%, transparent);
  transition: transform 0.18s, background-color 0.18s, box-shadow 0.18s;
}

[data-theme='dark'] .btn-primary {
  color: #0b0e15;
}

.btn-primary:hover {
  background: var(--accent-hover);
  transform: translateY(-1px);
  box-shadow: 0 8px 22px color-mix(in srgb, var(--accent) 38%, transparent);
}

.btn-ghost {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 14px;
  border-radius: 10px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  font-size: 13.5px;
  font-weight: 500;
  color: var(--text);
  transition: color 0.15s, border-color 0.15s, background-color 0.15s, transform 0.18s;
}

.btn-ghost:hover {
  color: var(--accent);
  border-color: var(--border-accent);
  background: var(--accent-bg);
  transform: translateY(-1px);
}

.btn-ghost svg {
  width: 15px;
  height: 15px;
}

/* ---------- 头像与数据条 ---------- */
.hero-visual {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 18px;
}

.avatar-stage {
  position: relative;
}

.avatar-halo {
  position: absolute;
  inset: -12px;
  border-radius: 30px;
  background: radial-gradient(circle, var(--glow-1) 0%, var(--glow-2) 55%, transparent 74%);
  filter: blur(18px);
  pointer-events: none;
}

.avatar-frame {
  position: relative;
  padding: 6px;
  border-radius: 26px;
  background: linear-gradient(
    140deg,
    color-mix(in srgb, var(--accent) 42%, transparent),
    var(--border),
    color-mix(in srgb, var(--gold) 36%, transparent)
  );
  box-shadow: var(--shadow-glow);
  transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
}

.avatar-frame:hover {
  transform: translateY(-3px) scale(1.015);
}

.avatar {
  display: block;
  width: 184px;
  height: 184px;
  border-radius: 20px;
  object-fit: cover;
  background: var(--surface);
}

.mini-stats {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  width: 100%;
  padding: 9px 14px;
  border-radius: 12px;
  background: var(--surface);
  border: 1px solid var(--border);
}

.stat-item {
  display: flex;
  align-items: baseline;
  gap: 5px;
}

.stat-val {
  font-family: var(--font-mono);
  font-size: 14.5px;
  font-weight: 700;
  color: var(--heading);
  font-variant-numeric: tabular-nums;
}

.stat-label {
  font-size: 12px;
  color: var(--muted);
}

.stat-sep {
  width: 1px;
  height: 14px;
  background: var(--border-strong);
}

/* ---------- 最近笔记双栏卡片网格 ---------- */
.recent {
  margin-top: 52px;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 20px;
}

.section-title-group {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.section-head h2 {
  font-size: 20px;
  font-weight: 700;
  color: var(--heading);
  letter-spacing: -0.01em;
}

.section-sub {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
}

.all-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--muted);
  transition: color 0.15s;
}

.all-link:hover {
  color: var(--accent);
}

.post-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.post-card {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 22px 24px 20px;
  border-radius: var(--radius-lg);
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-sm);
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.22s, box-shadow 0.22s;
}

.post-card:hover {
  transform: translateY(-3px);
  border-color: var(--border-accent);
  box-shadow: var(--shadow-md);
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.card-top time {
  font-family: var(--font-mono);
  font-size: 12.5px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.badge-new {
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--accent-bg);
  border: 1px solid color-mix(in srgb, var(--accent) 28%, transparent);
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 650;
  letter-spacing: 0.05em;
  color: var(--accent);
}

.card-read {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
}

.card-title {
  font-size: 18px;
  font-weight: 680;
  line-height: 1.45;
  color: var(--heading);
  transition: color 0.15s;
}

.post-card:hover .card-title {
  color: var(--accent);
}

.card-summary {
  margin-top: 10px;
  font-size: 14px;
  line-height: 1.7;
  color: var(--muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1;
}

.card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
  font-size: 12.5px;
  color: var(--muted);
}

.card-words {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.card-more {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-weight: 500;
  color: var(--muted);
  transition: color 0.18s;
}

.card-more .arrow {
  display: inline-block;
  transition: transform 0.18s;
}

.post-card:hover .card-more {
  color: var(--accent);
}

.post-card:hover .card-more .arrow {
  transform: translateX(3px);
}

.empty {
  padding: 32px 0;
  color: var(--muted);
}

@media (max-width: 820px) {
  .hero-card {
    grid-template-columns: 1fr;
    gap: 28px;
    padding: 28px 24px;
  }

  .hero-visual {
    order: -1;
    flex-direction: row;
    justify-content: flex-start;
    gap: 20px;
  }

  .avatar {
    width: 104px;
    height: 104px;
    border-radius: 16px;
  }

  .avatar-frame {
    padding: 4px;
    border-radius: 20px;
  }

  .mini-stats {
    width: auto;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    padding: 10px 16px;
  }

  .stat-sep {
    display: none;
  }

  .hero-name {
    font-size: 32px;
  }

  .hero-tagline {
    font-size: 19px;
  }

  .post-grid {
    grid-template-columns: 1fr;
    gap: 14px;
  }
}

@media (max-width: 640px) {
  .home {
    padding-top: 20px;
  }

  .hero-card {
    padding: 22px 18px;
    border-radius: 18px;
  }

  .post-card {
    padding: 18px 18px 16px;
  }

  .card-title {
    font-size: 16.5px;
  }
}
</style>
