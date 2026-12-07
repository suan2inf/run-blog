/**
 * 剪贴板复制与按钮短时反馈。
 */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      const ok = document.execCommand('copy')
      textarea.remove()
      return ok
    } catch {
      return false
    }
  }
}

export function flashFeedback(el, ok, labels, duration = 1200) {
  if (!el) return
  if (el._flashTimer) clearTimeout(el._flashTimer)
  el.textContent = ok ? labels.ok : labels.fail
  el.classList.remove('copied', 'copy-failed')
  el.classList.add(ok ? 'copied' : 'copy-failed')
  el._flashTimer = setTimeout(() => {
    el.textContent = labels.idle
    el.classList.remove('copied', 'copy-failed')
    el._flashTimer = null
  }, duration)
}
