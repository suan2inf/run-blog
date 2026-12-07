<template>
  <div class="app-shell">
    <!-- 顶部柔和氛围光与渐隐网格：仅作首屏氛围点缀，向下滚动阅读时完全退场 -->
    <div class="ambient-bg" aria-hidden="true">
      <div class="ambient-glow glow-left"></div>
      <div class="ambient-glow glow-right"></div>
      <div class="ambient-grid"></div>
    </div>

    <button class="skip-link" @click="skipToContent">跳到主要内容</button>
    <Navbar />
    <main class="main" id="main-content" tabindex="-1">
      <router-view v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </router-view>
    </main>
    <footer class="footer">
      <div class="container">
        <div class="footer-inner">
          <span class="footer-copy">© {{ year }} {{ AUTHOR }}</span>
          <nav class="footer-links" aria-label="页脚链接">
            <a :href="GITHUB_URL" target="_blank" rel="noopener noreferrer">GitHub</a>
            <a :href="feedUrl" target="_blank" rel="noopener">RSS</a>
          </nav>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import Navbar from './components/Navbar.vue'
import { AUTHOR, GITHUB_URL } from './site'

const year = new Date().getFullYear()
const feedUrl = `${import.meta.env.BASE_URL}feed.xml`

function skipToContent() {
  const el = document.getElementById('main-content')
  el?.focus({ preventScroll: true })
  el?.scrollIntoView()
}
</script>

<style scoped>
.app-shell {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  overflow-x: clip;
}

.ambient-bg {
  position: absolute;
  inset: 0 0 auto 0;
  height: 540px;
  pointer-events: none;
  overflow: hidden;
  z-index: 0;
}

.ambient-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(88px);
}

.glow-left {
  top: -160px;
  left: max(-120px, calc(50% - 620px));
  width: 580px;
  height: 440px;
  background: radial-gradient(circle, var(--glow-1) 0%, transparent 72%);
}

.glow-right {
  top: -120px;
  right: max(-140px, calc(50% - 660px));
  width: 540px;
  height: 420px;
  background: radial-gradient(circle, var(--glow-2) 0%, var(--glow-3) 48%, transparent 74%);
}

.ambient-grid {
  position: absolute;
  inset: 0;
  background-image: linear-gradient(to right, var(--grid-line) 1px, transparent 1px),
    linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px);
  background-size: 44px 44px;
  mask-image: radial-gradient(ellipse 75% 70% at 50% 0%, #000 0%, transparent 100%);
  -webkit-mask-image: radial-gradient(ellipse 75% 70% at 50% 0%, #000 0%, transparent 100%);
}

.skip-link {
  position: fixed;
  top: 10px;
  left: 16px;
  z-index: 200;
  padding: 8px 16px;
  border: none;
  border-radius: var(--radius-sm);
  background: var(--heading);
  color: var(--bg);
  font-size: 14px;
  cursor: pointer;
  transform: translateY(-300%);
  transition: transform 0.2s ease;
}

.skip-link:focus-visible {
  transform: none;
}

.main:focus {
  outline: none;
}

.main {
  position: relative;
  z-index: 1;
  flex: 1;
  width: 100%;
}

.page-enter-active,
.page-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(4px);
}

.page-leave-to {
  opacity: 0;
}

.footer {
  position: relative;
  z-index: 1;
  margin-top: 96px;
}

.footer-inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 26px 0 40px;
  border-top: 1px solid var(--border);
  font-size: 13.5px;
  color: var(--muted);
}

.footer-copy {
  font-family: var(--font-mono);
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.footer-links {
  display: flex;
  gap: 20px;
}

.footer-links a {
  transition: color 0.15s;
}

.footer-links a:hover {
  color: var(--accent);
}
</style>
