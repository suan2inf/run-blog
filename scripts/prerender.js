/**
 * 预渲染：把每个页面渲染成真实的静态 HTML，写进 dist/。
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { AUTHOR, SITE_TITLE, siteUrlFor } from '../src/site.js'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const distDir = join(root, 'dist')
const ssrDir = join(root, 'dist-ssr')

const HEAD_BLOCK = /<!--head:start-->[\s\S]*?<!--head:end-->/
const APP_PLACEHOLDER = '<!--app-html-->'

function escapeAttr(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** /article/dspark → article/dspark.html；/ → index.html */
function outputFileFor(path) {
  if (path === '/') return 'index.html'
  return `${path.replace(/^\/+|\/+$/g, '')}.html`
}

/** 统一按段 URL 编码，确保 canonical / og:url 与 sitemap.xml、feed.xml 完全一致。 */
function pageUrl(siteUrl, path) {
  if (path === '/') return siteUrl
  const encoded = path
    .replace(/^\/+/, '')
    .split('/')
    .map(segment => encodeURIComponent(segment))
    .join('/')
  return `${siteUrl}${encoded}`
}

function headTags(head, { url, siteUrl, preload }) {
  const tags = [
    `<title>${escapeAttr(head.title)}</title>`,
    `<meta name="description" content="${escapeAttr(head.description)}" />`,
  ]

  if (head.noindex) {
    tags.push('<meta name="robots" content="noindex" />')
  } else {
    tags.push(`<link rel="canonical" href="${escapeAttr(url)}" />`)
  }

  tags.push(
    `<meta property="og:type" content="${head.type || 'website'}" />`,
    `<meta property="og:site_name" content="${escapeAttr(SITE_TITLE)}" />`,
    `<meta property="og:title" content="${escapeAttr(head.ogTitle || head.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(head.description)}" />`,
    `<meta property="og:url" content="${escapeAttr(url)}" />`,
    `<meta property="og:image" content="${siteUrl}og-cover.png" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta name="twitter:card" content="summary_large_image" />'
  )

  if (head.type === 'article') {
    if (head.published) {
      tags.push(`<meta property="article:published_time" content="${escapeAttr(head.published)}" />`)
    }
    if (Array.isArray(head.tags)) {
      for (const tag of head.tags) {
        tags.push(`<meta property="article:tag" content="${escapeAttr(tag)}" />`)
      }
    }
    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: head.ogTitle,
      description: head.description,
      datePublished: head.published || undefined,
      keywords: head.tags?.length ? head.tags : undefined,
      url,
      author: { '@type': 'Person', name: AUTHOR, url: siteUrl },
    }
    tags.push(
      `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`
    )
  }

  for (const href of preload) {
    tags.push(`<link rel="modulepreload" crossorigin href="${encodeURI(href)}" />`)
  }

  return tags.join('\n    ')
}

function fillTemplate(template, { head, appHtml }) {
  return template
    .replace(HEAD_BLOCK, () => head)
    .replace(APP_PLACEHOLDER, () => appHtml)
}

async function main() {
  const templatePath = join(distDir, 'index.html')
  const entryPath = join(ssrDir, 'entry-server.js')
  if (!existsSync(templatePath) || !existsSync(entryPath)) {
    throw new Error('缺少构建产物：请通过 npm run build 运行（需要先完成两次 vite build）')
  }

  const template = readFileSync(templatePath, 'utf8')
  if (!HEAD_BLOCK.test(template) || !template.includes(APP_PLACEHOLDER)) {
    throw new Error('dist/index.html 里找不到 <!--head:start--> / <!--app-html--> 标记')
  }

  const manifestPath = join(distDir, '.vite', 'manifest.json')
  const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : {}

  const { render, prerenderRoutes, base } = await import(pathToFileURL(entryPath).href)
  const siteUrl = siteUrlFor(base)

  const contentChunk = fileKey => {
    const key = Object.keys(manifest).find(k => k.startsWith(`content/articles/${fileKey}.md`))
    return key ? [`${base}${manifest[key].file}`] : []
  }

  const routes = prerenderRoutes()
  for (const entry of routes) {
    const path = typeof entry === 'string' ? entry : entry.path
    const fileKey = typeof entry === 'string' ? null : entry.file
    const { html, head, route } = await render(path)
    if (route.name === 'not-found') {
      throw new Error(`预渲染路由 ${path} 落到了 404，检查路由表`)
    }

    const preload =
      route.name === 'article' ? contentChunk(fileKey || route.params.slug) : []
    const url = pageUrl(siteUrl, path)
    const page = fillTemplate(template, {
      head: headTags(head, { url, siteUrl, preload }),
      appHtml: html,
    })

    const file = join(distDir, outputFileFor(path))
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, page)
    console.log(`  prerender  ${outputFileFor(path).padEnd(32)} ${(page.length / 1024).toFixed(1)} KB`)
  }

  const notFound = fillTemplate(template, {
    head: headTags(
      { title: `页面不存在 · ${SITE_TITLE}`, description: '', noindex: true },
      { url: siteUrl, siteUrl, preload: [] }
    ),
    appHtml: '',
  })
  writeFileSync(join(distDir, '404.html'), notFound)
  console.log(`  prerender  404.html（空壳）`)

  rmSync(join(distDir, '.vite'), { recursive: true, force: true })
  rmSync(ssrDir, { recursive: true, force: true })

  console.log(`  ✓ 预渲染完成：${routes.length} 个页面 + 404.html`)
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
