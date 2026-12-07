<template>
  <div class="container about">
    <h1 class="page-title rise">关于</h1>

    <div class="profile-card rise">
      <div class="avatar-ring">
        <img
          class="avatar"
          :src="avatarUrl"
          width="92"
          height="92"
          alt="Suan2INF 的头像"
          decoding="async"
        />
      </div>
      <div class="profile-info">
        <p class="profile-name">{{ AUTHOR }}</p>
        <p class="profile-lyric">
          <span v-for="line in TAGLINE" :key="line">{{ line }}</span>
        </p>
        <div class="profile-chips">
          <span v-for="item in FOCUS_TAGS" :key="item" class="chip">{{ item }}</span>
        </div>
      </div>
    </div>

    <div class="about-grid rise rise-delay-1">
      <section class="card" aria-labelledby="about-me">
        <h2 id="about-me">关于我</h2>
        <dl class="facts">
          <div>
            <dt>背景</dt>
            <dd>数学专业本科生，喜欢折腾计算机和人工智能</dd>
          </div>
          <div>
            <dt>关注</dt>
            <dd>操作系统、计算机体系结构、嵌入式系统、AI Infra，以及数学和强化学习</dd>
          </div>
        </dl>
      </section>

      <section class="card" aria-labelledby="about-contact">
        <h2 id="about-contact">找到我</h2>
        <dl class="facts">
          <div>
            <dt>GitHub</dt>
            <dd><a :href="GITHUB_URL" target="_blank" rel="noopener noreferrer">@suan2inf</a></dd>
          </div>
          <div>
            <dt>RSS</dt>
            <dd><a :href="feedUrl" target="_blank" rel="noopener">订阅全文 feed.xml</a></dd>
          </div>
          <div>
            <dt>仓库</dt>
            <dd><a :href="REPO_URL" target="_blank" rel="noopener noreferrer">suan2inf/run-blog</a></dd>
          </div>
        </dl>
      </section>
    </div>

    <section class="card blog-note rise rise-delay-2" aria-labelledby="about-blog">
      <h2 id="about-blog">这个博客</h2>
      <p class="motto">比起做什么了不得的大事，我更喜欢单纯地探索与实验，并诚实地记录下来。</p>
      <p>文章难免有错漏，欢迎在 GitHub 上提 Issue 或 PR 指正。</p>
    </section>

    <p class="colophon">
      本站是纯静态站点：Vue 3 + Vite 预渲染，文章由 markdown-it、KaTeX、Shiki 在构建期静态生成，托管于 GitHub Pages。
      <a :href="REPO_URL" target="_blank" rel="noopener noreferrer">查看源码</a>
    </p>
  </div>
</template>

<script setup>
import { AUTHOR, FOCUS_TAGS, GITHUB_URL, REPO_URL, TAGLINE } from '../site'

const avatarUrl = `${import.meta.env.BASE_URL}avatar.webp`
const feedUrl = `${import.meta.env.BASE_URL}feed.xml`
</script>

<style scoped>
.about {
  padding-top: 40px;
}

.profile-card {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-top: 24px;
  padding: 26px 28px;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  background: color-mix(in srgb, var(--bg-elevated) 86%, transparent);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  box-shadow: var(--shadow-sm);
}

.avatar-ring {
  padding: 4px;
  border-radius: 20px;
  background: linear-gradient(
    140deg,
    color-mix(in srgb, var(--accent) 42%, transparent),
    var(--border),
    color-mix(in srgb, var(--gold) 34%, transparent)
  );
  flex-shrink: 0;
}

.avatar {
  display: block;
  width: 92px;
  height: 92px;
  border-radius: 16px;
  object-fit: cover;
}

.profile-name {
  font-size: 25px;
  font-weight: 780;
  letter-spacing: -0.02em;
  color: var(--heading);
  margin-bottom: 6px;
}

.profile-lyric {
  display: flex;
  flex-direction: column;
  gap: 1px;
  margin-bottom: 12px;
  font-family: var(--font-serif-italic);
  font-style: italic;
  font-weight: 600;
  font-size: 19px;
  line-height: 1.4;
  letter-spacing: 0.02em;
}

.profile-lyric span {
  display: inline-block;
  width: fit-content;
  background: linear-gradient(110deg, var(--accent) 0%, var(--heading) 58%, var(--gold) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

[data-theme='dark'] .profile-lyric span {
  background: linear-gradient(110deg, #b8d5f7 0%, #e8eef8 52%, var(--gold) 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.profile-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.chip {
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--accent-bg);
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--accent);
}

.about-grid {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: 18px;
  margin-top: 20px;
}

.card {
  padding: 24px 26px;
  border-radius: var(--radius-lg);
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  box-shadow: var(--shadow-sm);
}

.blog-note {
  margin-top: 18px;
}

.motto {
  padding: 12px 16px;
  margin-bottom: 16px;
  border-left: 3px solid var(--accent);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  background: var(--accent-bg);
  font-size: 15.5px;
  font-weight: 550;
  color: var(--heading);
}

h2 {
  font-size: 15px;
  font-weight: 650;
  color: var(--heading);
  margin-bottom: 14px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--border);
}

p {
  line-height: 1.85;
  margin-bottom: 0.9em;
}

.blog-note p:last-child {
  margin-bottom: 0;
}

.facts > div {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr);
  gap: 14px;
  padding: 8px 0;
}

dt {
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--muted);
}

dd {
  color: var(--heading);
  line-height: 1.65;
}

dd a {
  color: var(--accent);
  word-break: break-all;
}

dd a:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.colophon {
  margin-top: 36px;
  padding-top: 20px;
  border-top: 1px solid var(--border);
  font-size: 13.5px;
  color: var(--muted);
}

.colophon a {
  color: var(--accent);
}

.colophon a:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

@media (max-width: 760px) {
  .about-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .about {
    padding-top: 26px;
  }

  .profile-card {
    flex-direction: column;
    align-items: flex-start;
    padding: 20px 18px;
    gap: 16px;
  }

  .avatar {
    width: 74px;
    height: 74px;
  }

  .profile-lyric {
    font-size: 17px;
  }

  .card {
    padding: 20px 18px;
  }
}
</style>
