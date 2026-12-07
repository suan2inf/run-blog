import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * 文章页滚动状态：阅读进度（0-100）、回到顶部按钮显隐、当前高亮目录项 id。
 * 所有 DOM 读取都在浏览器端 onMounted 后进行，不影响预渲染与水合。
 */
export function useReadingProgress(tocRef) {
  const progress = ref(0)
  const showTopFab = ref(false)
  const activeId = ref('')
  let ticking = false

  function updateProgress() {
    const doc = document.documentElement
    const total = doc.scrollHeight - doc.clientHeight
    progress.value = total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0
  }

  function updateActiveHeading() {
    const items = tocRef.value || []
    let current = ''
    for (const item of items) {
      const el = document.getElementById(item.id)
      if (!el) continue
      if (el.getBoundingClientRect().top <= 108) current = item.id
      else break
    }
    activeId.value = current || items[0]?.id || ''
  }

  function recalculate() {
    if (typeof window === 'undefined') return
    showTopFab.value = window.scrollY > 360
    updateProgress()
    updateActiveHeading()
  }

  function onScroll() {
    showTopFab.value = window.scrollY > 360
    if (ticking) return
    ticking = true
    requestAnimationFrame(() => {
      updateProgress()
      updateActiveHeading()
      ticking = false
    })
  }

  onMounted(() => {
    window.addEventListener('scroll', onScroll, { passive: true })
    recalculate()
  })

  onBeforeUnmount(() => {
    window.removeEventListener('scroll', onScroll)
  })

  return { progress, showTopFab, activeId, recalculate }
}
