<template>
  <header class="navbar-wrap">
    <div class="container navbar-inner">
      <router-link to="/" class="brand">
        <img
          class="brand-avatar"
          :src="avatarUrl"
          width="30"
          height="30"
          alt=""
          aria-hidden="true"
          decoding="async"
        />
        <span class="brand-name">{{ AUTHOR }}</span>
      </router-link>

      <nav class="nav-right" aria-label="主导航">
        <div class="nav-pills">
          <router-link to="/" :class="{ on: section === 'home' }">首页</router-link>
          <router-link to="/blog" :class="{ on: section === 'blog' }">文章</router-link>
          <router-link to="/about" :class="{ on: section === 'about' }">关于</router-link>
        </div>

        <div class="nav-actions">
          <router-link
            to="/blog"
            class="icon-btn"
            title="搜索文章（/）"
            aria-label="搜索文章"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </router-link>

          <button
            class="icon-btn theme-btn"
            type="button"
            @click="toggleTheme"
            title="切换亮色 / 暗色"
            aria-label="切换亮色 / 暗色主题"
          >
            <svg class="icon-sun" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4.5" />
              <path d="M12 2v2.5M12 19.5V22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2 12h2.5M19.5 12H22M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
            </svg>
            <svg class="icon-moon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
            </svg>
          </button>
        </div>
      </nav>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { toggleTheme } from '../composables/useTheme'
import { AUTHOR } from '../site'

const route = useRoute()
const avatarUrl = `${import.meta.env.BASE_URL}avatar.webp`

const section = computed(() => {
  if (route.name === 'home') return 'home'
  if (route.name === 'blog' || route.name === 'article') return 'blog'
  if (route.name === 'about') return 'about'
  return ''
})
</script>

<style scoped>
.navbar-wrap {
  position: sticky;
  top: 0;
  z-index: 100;
  background: var(--bg-glass);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-bottom: 1px solid var(--border);
}

.navbar-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 62px;
  gap: 16px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--heading);
  transition: opacity 0.15s;
}

.brand:hover {
  opacity: 0.85;
}

.brand-avatar {
  width: 30px;
  height: 30px;
  border-radius: 9px;
  object-fit: cover;
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-sm);
  background: var(--surface);
}

.brand-name {
  font-size: 16.5px;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.nav-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.nav-pills {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
}

.nav-pills a {
  padding: 4px 13px;
  border-radius: 999px;
  font-size: 13.5px;
  font-weight: 500;
  color: var(--muted);
  transition: color 0.15s, background-color 0.15s, box-shadow 0.15s;
}

.nav-pills a:hover {
  color: var(--heading);
}

.nav-pills a.on {
  color: var(--heading);
  background: var(--bg-elevated);
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
}

[data-theme='dark'] .nav-pills a.on {
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid transparent;
  border-radius: 10px;
  background: none;
  color: var(--muted);
  cursor: pointer;
  transition: color 0.15s, background-color 0.15s, border-color 0.15s;
}

.icon-btn:hover {
  color: var(--heading);
  background: var(--surface);
  border-color: var(--border);
}

.icon-sun,
[data-theme='dark'] .icon-moon {
  display: none;
}

[data-theme='dark'] .icon-sun {
  display: block;
}

@media (max-width: 640px) {
  .navbar-inner {
    height: 58px;
    gap: 8px;
  }

  .nav-pills a {
    padding: 4px 10px;
    font-size: 13px;
  }

  .nav-right {
    gap: 6px;
  }

  .icon-btn {
    width: 30px;
    height: 30px;
  }
}

@media (max-width: 400px) {
  .brand-name {
    font-size: 15px;
  }

  .nav-pills a {
    padding: 3px 8px;
    font-size: 12.5px;
  }
}
</style>
