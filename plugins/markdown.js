import MarkdownIt from 'markdown-it'
import katex from 'katex'
import { bundledLanguages, createHighlighter } from 'shiki'

/**
 * 构建期 Markdown 渲染器：Markdown → { html, toc, text }。
 *
 * 支持：
 * - CommonMark + 表格 + 删除线 + 自动链接 + 内联 HTML
 * - $行内公式$ / $$块级公式$$（KaTeX）
 * - ```lang 代码块（Shiki，亮/暗双主题，带顶栏语言标签与一键复制）
 * - GitHub 风格提示块：> [!NOTE] / [!TIP] / [!IMPORTANT] / [!WARNING] / [!CAUTION]
 * - 独立图片自动包成 <figure> + <figcaption>（配合前端灯箱点击放大）
 * - mode: 'web'（默认，网页用）| 'rss'（订阅源用：纯 MathML、去掉网页交互按钮和锚点）
 */

const CODE_THEMES = { light: 'github-light', dark: 'github-dark' }
const PLAIN_LANGS = new Set(['', 'text', 'txt', 'plain', 'plaintext', 'output', 'log'])

const CALLOUT_LABELS = {
  NOTE: '注',
  TIP: '提示',
  IMPORTANT: '要点',
  WARNING: '注意',
  CAUTION: '警示',
}

let highlighterPromise = null

function getHighlighter() {
  highlighterPromise ||= createHighlighter({ themes: Object.values(CODE_THEMES), langs: [] })
  return highlighterPromise
}

/**
 * 标题 id：完全由标题文本推导，同文本必然同 id，跟渲染顺序无关。
 * 规则与历史版本保持一致，确保已经分享出去的小节链接永不失效。
 */
export function headingId(text) {
  const raw = String(text ?? '').trim()
  const slug = raw
    .toLowerCase()
    .replace(/[^\w一-龥]+/g, '-')
    .replace(/^-+|-+$/g, '')
  if (slug) {
    return /^[0-9]/.test(slug) ? `s-${slug}` : slug
  }
  let hash = 0
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash * 31 + raw.charCodeAt(i)) | 0
  }
  return `h-${(hash >>> 0).toString(36)}`
}

/* ---------- KaTeX ---------- */

function renderMath(content, displayMode, mode) {
  return katex.renderToString(content, {
    displayMode,
    throwOnError: false,
    strict: false,
    // RSS 阅读器不会加载 KaTeX CSS，只输出标准 MathML 避免公式重复渲染和错位
    output: mode === 'rss' ? 'mathml' : 'htmlAndMathml',
  })
}

/** 行内：$...$；也接受段落里的 $$...$$（按块级样式渲染）。 */
function mathInline(state, silent) {
  const { src } = state
  const start = state.pos
  if (src.charCodeAt(start) !== 0x24 /* $ */) return false

  const display = src.charCodeAt(start + 1) === 0x24
  const marker = display ? '$$' : '$'
  const contentStart = start + marker.length

  let end = contentStart
  for (;;) {
    end = src.indexOf(marker, end)
    if (end === -1) return false
    if (src.charCodeAt(end - 1) === 0x5c /* \ */) {
      end += 1
      continue
    }
    break
  }

  const content = src.slice(contentStart, end)
  if (!content) return false
  if (!display) {
    if (/^\s|\s$/.test(content) || /\d/.test(src[end + 1] || '')) return false
  }

  if (!silent) {
    const token = state.push(display ? 'math_inline_display' : 'math_inline', 'math', 0)
    token.content = content
    token.markup = marker
  }
  state.pos = end + marker.length
  return true
}

/** 块级：单行 $$...$$，或者 $$ 开头、$$ 结尾的多行。 */
function mathBlock(state, startLine, endLine, silent) {
  const lineStart = state.bMarks[startLine] + state.tShift[startLine]
  const lineEnd = state.eMarks[startLine]
  if (state.sCount[startLine] - state.blkIndent >= 4) return false
  if (state.src.slice(lineStart, lineStart + 2) !== '$$') return false

  const firstLine = state.src.slice(lineStart + 2, lineEnd).trim()
  let content
  let lastLine = startLine

  if (firstLine.endsWith('$$')) {
    content = firstLine.slice(0, -2)
  } else {
    const lines = firstLine ? [firstLine] : []
    let closed = false
    for (lastLine = startLine + 1; lastLine < endLine; lastLine += 1) {
      const line = state.src.slice(state.bMarks[lastLine] + state.tShift[lastLine], state.eMarks[lastLine])
      if (line.trim().endsWith('$$')) {
        lines.push(line.trim().slice(0, -2))
        closed = true
        break
      }
      lines.push(line)
    }
    if (!closed) return false
    content = lines.join('\n')
  }

  if (!content.trim()) return false
  if (silent) return true

  const token = state.push('math_block', 'math', 0)
  token.block = true
  token.content = content
  token.markup = '$$'
  token.map = [startLine, lastLine + 1]
  state.line = lastLine + 1
  return true
}

/* ---------- 工具 ---------- */

function inlineText(token) {
  if (!token?.children) return token?.content || ''
  return token.children
    .map(child => {
      if (child.type === 'softbreak' || child.type === 'hardbreak') return ' '
      if (child.type === 'image') return inlineText(child)
      return ['text', 'code_inline', 'math_inline', 'math_inline_display'].includes(child.type)
        ? child.content
        : ''
    })
    .join('')
}

function withBase(base, path) {
  if (!path.startsWith('/') || path.startsWith('//')) return path
  if (path.startsWith(base)) return path
  return base + path.slice(1)
}

/* ---------- Core 插件：Callout / Figure / Headings ---------- */

/** 把 GitHub 风格 > [!NOTE] ... 转换成语义化 callout 提示块。 */
function transformCallouts(state) {
  const { tokens } = state
  for (let i = 0; i < tokens.length; i += 1) {
    if (tokens[i].type !== 'blockquote_open') continue

    // 找到配对的 blockquote_close
    let depth = 1
    let closeIdx = -1
    for (let j = i + 1; j < tokens.length; j += 1) {
      if (tokens[j].type === 'blockquote_open') depth += 1
      else if (tokens[j].type === 'blockquote_close') {
        depth -= 1
        if (depth === 0) {
          closeIdx = j
          break
        }
      }
    }
    if (closeIdx === -1) continue

    const firstInline = tokens[i + 2]
    if (tokens[i + 1]?.type !== 'paragraph_open' || firstInline?.type !== 'inline') continue

    const match = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]+([^\n]*))?(?:\n|$)/i.exec(
      firstInline.content
    )
    if (!match) continue

    const kind = match[1].toUpperCase()
    const customTitle = (match[2] || '').trim()
    const label = customTitle || CALLOUT_LABELS[kind] || kind

    // 从 inline.children 中剥离首行标记
    const children = firstInline.children || []
    if (children.length && children[0].type === 'text') {
      children[0].content = children[0].content.replace(
        /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]+[^\n]*)?/i,
        ''
      )
      if (!children[0].content) children.shift()
      if (children[0]?.type === 'softbreak' || children[0]?.type === 'hardbreak') children.shift()
    }
    firstInline.content = firstInline.content.slice(match[0].length)

    tokens[i].tag = 'aside'
    tokens[i].attrSet('class', `callout callout-${kind.toLowerCase()}`)
    tokens[closeIdx].tag = 'aside'

    const titleToken = new state.Token('html_block', '', 0)
    titleToken.content = `<p class="callout-title">${state.md.utils.escapeHtml(label)}</p>\n`

    // 如果第一段剥离标记后已空，直接替换成 titleToken；否则插在第一段之前
    const paragraphEmpty = !firstInline.children?.some(c => c.type !== 'text' || c.content.trim())
    if (paragraphEmpty) {
      tokens.splice(i + 1, 3, titleToken)
    } else {
      tokens.splice(i + 1, 0, titleToken)
    }
  }
}

/** 把独占一段的图片转成 <figure> + <figcaption>，方便展示图注与点击灯箱放大。 */
function transformFigures(state) {
  const { tokens } = state
  for (let i = 0; i < tokens.length - 2; i += 1) {
    if (tokens[i].type !== 'paragraph_open') continue
    const inline = tokens[i + 1]
    if (inline?.type !== 'inline' || tokens[i + 2]?.type !== 'paragraph_close') continue
    if (inline.children?.length !== 1 || inline.children[0].type !== 'image') continue

    const img = inline.children[0]
    const alt = inlineText(img).trim()

    tokens[i].tag = 'figure'
    tokens[i].attrSet('class', 'article-figure')
    img.attrJoin('class', 'zoomable')

    if (alt) {
      const cap = new state.Token('html_inline', '', 0)
      cap.content = `<figcaption>${state.md.utils.escapeHtml(alt)}</figcaption>`
      inline.children.push(cap)
    }

    tokens[i + 2].tag = 'figure'
  }
}

/* ---------- 渲染器 ---------- */

function createMarkdownIt({ base, highlighter, mode }) {
  const md = new MarkdownIt({ html: true, linkify: true, breaks: false })
  const { escapeHtml } = md.utils
  const isRss = mode === 'rss'

  md.inline.ruler.before('escape', 'math_inline', mathInline)
  md.block.ruler.before('fence', 'math_block', mathBlock, {
    alt: ['paragraph', 'reference', 'blockquote', 'list'],
  })

  md.renderer.rules.math_inline = (tokens, idx) => renderMath(tokens[idx].content, false, mode)
  md.renderer.rules.math_inline_display = (tokens, idx) => renderMath(tokens[idx].content, true, mode)
  md.renderer.rules.math_block = (tokens, idx) =>
    `<div class="math-block">${renderMath(tokens[idx].content, true, mode)}</div>\n`

  md.core.ruler.push('callouts', transformCallouts)
  if (!isRss) md.core.ruler.push('figures', transformFigures)

  // 标题：生成 id、去重、收集目录；网页模式下追加「#」锚点
  md.core.ruler.push('headings', state => {
    const { tokens, env } = state

    if (tokens[0]?.type === 'heading_open' && tokens[0].tag === 'h1') {
      tokens.splice(0, 3)
    }

    const used = new Map()
    const headings = []
    for (let i = 0; i < tokens.length; i += 1) {
      const token = tokens[i]
      if (token.type !== 'heading_open') continue

      const inline = tokens[i + 1]
      const text = inlineText(inline).trim()
      let id = headingId(text)
      const seen = used.get(id) || 0
      used.set(id, seen + 1)
      if (seen) id = `${id}-${seen}`

      token.attrSet('id', id)
      headings.push({ level: Number(token.tag.slice(1)), id, text })

      if (!isRss) {
        const anchor = new state.Token('html_inline', '', 0)
        anchor.content = `<a class="heading-anchor" href="#${escapeHtml(id)}" aria-label="复制本节链接">#</a>`
        inline.children.push(anchor)
      }
    }

    const minLevel = headings.length ? Math.min(...headings.map(h => h.level)) : 2
    env.toc = headings
      .filter(h => h.level <= minLevel + 1)
      .map(h => ({ id: h.id, text: h.text, depth: h.level - minLevel }))
  })

  // 链接：站外新窗口打开；站内补 base
  const renderToken = (tokens, idx, options, env, self) => self.renderToken(tokens, idx, options)
  const linkOpen = md.renderer.rules.link_open || renderToken
  md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
    const token = tokens[idx]
    const href = token.attrGet('href') || ''
    if (/^https?:\/\//i.test(href)) {
      token.attrSet('target', '_blank')
      token.attrSet('rel', 'noopener noreferrer')
      token.attrJoin('class', 'external-link')
    } else {
      token.attrSet('href', withBase(base, href))
    }
    return linkOpen(tokens, idx, options, env, self)
  }

  // 图片：自动补 base + 懒加载
  const image = md.renderer.rules.image
  md.renderer.rules.image = (tokens, idx, options, env, self) => {
    const token = tokens[idx]
    token.attrSet('src', withBase(base, token.attrGet('src') || ''))
    if (!isRss) {
      token.attrSet('loading', 'lazy')
      token.attrSet('decoding', 'async')
    }
    return image(tokens, idx, options, env, self)
  }

  md.renderer.rules.table_open = () => '<div class="table-wrap">\n<table>\n'
  md.renderer.rules.table_close = () => '</table>\n</div>\n'

  // 代码块：网页版带顶栏（语言标签 + 复制按钮），RSS 版输出干净的 <pre><code>
  md.renderer.rules.fence = (tokens, idx) => {
    const token = tokens[idx]
    const infoParts = token.info.trim().split(/\s+/)
    const lang = (infoParts[0] || '').toLowerCase()
    const title = infoParts.slice(1).join(' ')
    const code = token.content.replace(/\n$/, '')
    const isPlain = PLAIN_LANGS.has(lang)

    if (isRss) {
      return `<pre><code>${escapeHtml(code)}</code></pre>\n`
    }

    const inner =
      !isPlain && highlighter.getLoadedLanguages().includes(lang)
        ? highlighter.codeToHtml(code, { lang, themes: CODE_THEMES, defaultColor: false })
        : `<pre class="shiki" tabindex="0"><code>${escapeHtml(code)}</code></pre>`

    const label = title || (!isPlain ? lang : 'text')
    return (
      `<div class="code-block" data-lang="${escapeHtml(lang || 'text')}">` +
      `<div class="code-bar">` +
      `<span class="code-lang">${escapeHtml(label)}</span>` +
      `<button class="code-copy" type="button" aria-label="复制代码">复制</button>` +
      `</div>` +
      `${inner}</div>\n`
    )
  }

  return md
}

function collectText(tokens) {
  const parts = []
  for (const token of tokens) {
    if (token.type === 'inline') parts.push(inlineText(token))
    else if (token.type === 'fence' || token.type === 'code_block') parts.push(token.content)
  }
  return parts.join('\n')
}

export async function createRenderer({ base = '/', mode = 'web' } = {}) {
  const highlighter = mode === 'rss' ? null : await getHighlighter()
  const md = createMarkdownIt({ base, highlighter, mode })
  const cache = new Map()

  return async function render(markdown) {
    const source = String(markdown)
    if (cache.has(source)) return cache.get(source)

    const env = {}
    const tokens = md.parse(source, env)

    if (highlighter) {
      const langs = new Set(
        tokens
          .filter(t => t.type === 'fence')
          .map(t => t.info.trim().split(/\s+/)[0].toLowerCase())
          .filter(lang => lang && !PLAIN_LANGS.has(lang) && lang in bundledLanguages)
      )
      const missing = [...langs].filter(lang => !highlighter.getLoadedLanguages().includes(lang))
      if (missing.length) await highlighter.loadLanguage(...missing)
    }

    const result = {
      html: md.renderer.render(tokens, md.options, env),
      toc: env.toc || [],
      text: collectText(tokens),
    }
    cache.set(source, result)
    return result
  }
}
