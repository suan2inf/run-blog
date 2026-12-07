<template>
  <ul class="toc-list" ref="listRef">
    <li v-for="item in items" :key="item.id" :class="`depth-${item.depth}`">
      <a
        :href="`#${item.id}`"
        :data-toc-id="item.id"
        :class="{ active: item.id === activeId }"
        :aria-current="item.id === activeId ? 'location' : undefined"
        @click.prevent="emit('navigate', item.id)"
      >{{ item.text }}</a>
    </li>
  </ul>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue'

const props = defineProps({
  items: { type: Array, required: true },
  activeId: { type: String, default: '' },
})

const emit = defineEmits(['navigate'])
const listRef = ref(null)

/**
 * 长文目录自动跟随：仅调整目录容器自身的 scrollTop，不干扰主页面滚动。
 */
function scrollActiveIntoView(id) {
  if (!id || !listRef.value) return
  const link = listRef.value.querySelector(`[data-toc-id="${CSS.escape(id)}"]`)
  if (!link) return
  let container = listRef.value.parentElement
  while (container && container !== document.body) {
    const overflowY = getComputedStyle(container).overflowY
    if (overflowY === 'auto' || overflowY === 'scroll') break
    container = container.parentElement
  }
  if (!container || container === document.body) return
  const cRect = container.getBoundingClientRect()
  const lRect = link.getBoundingClientRect()
  const margin = 40
  if (lRect.top < cRect.top + margin || lRect.bottom > cRect.bottom - margin) {
    const target = container.scrollTop + (lRect.top - cRect.top) - container.clientHeight / 2 + lRect.height / 2
    container.scrollTo({ top: Math.max(0, target), behavior: 'smooth' })
  }
}

watch(
  () => props.activeId,
  id => {
    if (typeof window === 'undefined') return
    nextTick(() => scrollActiveIntoView(id))
  }
)
</script>

<style scoped>
.toc-list {
  list-style: none;
  border-left: 1px solid var(--border);
}

.toc-list a {
  display: block;
  padding: 4px 0 4px 12px;
  margin-left: -1px;
  border-left: 2px solid transparent;
  color: var(--muted);
  transition: color 0.15s, border-color 0.15s;
}

.toc-list a:hover {
  color: var(--heading);
}

.toc-list a.active {
  color: var(--accent);
  border-left-color: var(--accent);
  font-weight: 500;
}

.depth-1 a {
  padding-left: 24px;
  font-size: 0.94em;
}
</style>
