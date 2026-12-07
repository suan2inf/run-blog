<template>
  <Teleport to="body" v-if="mounted">
    <Transition name="lb">
      <div
        v-if="src"
        class="lightbox-overlay"
        role="dialog"
        aria-modal="true"
        :aria-label="alt || '图片预览'"
        @click.self="emit('close')"
      >
        <button
          type="button"
          class="lightbox-close"
          @click="emit('close')"
          aria-label="关闭预览"
          title="关闭（Esc）"
        >×</button>
        <figure class="lightbox-frame" @click.self="emit('close')">
          <img :src="src" :alt="alt" />
          <figcaption v-if="alt">{{ alt }}</figcaption>
        </figure>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  src: { type: String, default: '' },
  alt: { type: String, default: '' },
})

const emit = defineEmits(['close'])
const mounted = ref(false)

function onKeydown(event) {
  if (event.key === 'Escape' && props.src) emit('close')
}

watch(
  () => props.src,
  val => {
    if (typeof document === 'undefined') return
    document.body.style.overflow = val ? 'hidden' : ''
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
</script>

<style scoped>
.lightbox-overlay {
  position: fixed;
  inset: 0;
  z-index: 220;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px;
  background: rgba(14, 16, 20, 0.84);
  backdrop-filter: blur(4px);
  cursor: zoom-out;
}

.lightbox-close {
  position: fixed;
  top: 18px;
  right: 22px;
  width: 38px;
  height: 38px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 50%;
  background: rgba(20, 22, 27, 0.72);
  color: #f3f4f6;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.15s;
}

.lightbox-close:hover {
  background: rgba(40, 44, 52, 0.9);
}

.lightbox-frame {
  max-width: min(1160px, 94vw);
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  cursor: default;
}

.lightbox-frame img {
  max-width: 100%;
  max-height: calc(90vh - 44px);
  border-radius: var(--radius);
  background: #fff;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
}

.lightbox-frame figcaption {
  font-size: 13.5px;
  color: #d4d7de;
  text-align: center;
}

.lb-enter-active,
.lb-leave-active {
  transition: opacity 0.18s ease;
}

.lb-enter-from,
.lb-leave-to {
  opacity: 0;
}
</style>
