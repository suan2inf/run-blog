import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { autoSummary, countWords, estimateReadTime, parseFrontmatter } from '../src/data/text-utils.js'
import { createRenderer } from './markdown.js'

/**
 * 文章内容插件：
 * 1. virtual:articles-manifest —— 文章元数据清单（随主包内嵌）
 * 2. content/articles/xxx.md?article —— 构建期渲染好的单篇正文 { html, toc }
 * 3. virtual:search-index —— 全文搜索索引（按需加载）
 */
const MANIFEST_ID = 'virtual:articles-manifest'
const SEARCH_ID = 'virtual:search-index'
const RESOLVED_MANIFEST = '\0' + MANIFEST_ID
const RESOLVED_SEARCH = '\0' + SEARCH_ID
const ARTICLE_QUERY = '?article'

function articlesDir() {
  return join(process.cwd(), 'content', 'articles')
}

function listArticleFiles(dir) {
  try {
    return readdirSync(dir).filter(name => name.endsWith('.md'))
  } catch {
    return []
  }
}

export function buildManifest(dir = articlesDir()) {
  return listArticleFiles(dir)
    .map(name => {
      const raw = readFileSync(join(dir, name), 'utf8')
      const { data, content } = parseFrontmatter(raw)
      const file = name.replace(/\.md$/i, '')
      const slug = String(data.slug || file).trim()

      if (!data.title || !data.date) {
        console.warn(`[articles-manifest] 提示：${name} 缺少 ${!data.title ? 'title' : 'date'} 字段`)
      }

      return {
        slug,
        file,
        title: data.title || slug,
        date: String(data.date || ''),
        summary: data.summary || autoSummary(content),
        category: data.category || '',
        tags: Array.isArray(data.tags) ? data.tags : [],
        readTime: estimateReadTime(content),
        wordCount: countWords(content).total,
      }
    })
    .sort((a, b) => {
      if (a.date === b.date) return a.slug.localeCompare(b.slug)
      return a.date < b.date ? 1 : -1
    })
}

export function articlesManifestPlugin() {
  let renderPromise = null
  let base = '/'

  const getRender = () => (renderPromise ||= createRenderer({ base }))

  async function renderFile(filePath) {
    const { content } = parseFrontmatter(readFileSync(filePath, 'utf8'))
    const render = await getRender()
    return render(content)
  }

  return {
    name: 'run-blog:articles-manifest',

    configResolved(config) {
      base = config.base || '/'
    },

    resolveId(id) {
      if (id === MANIFEST_ID) return RESOLVED_MANIFEST
      if (id === SEARCH_ID) return RESOLVED_SEARCH
    },

    async load(id) {
      if (id === RESOLVED_MANIFEST) {
        return `export default ${JSON.stringify(buildManifest())}`
      }

      if (id === RESOLVED_SEARCH) {
        const dir = articlesDir()
        const manifest = buildManifest(dir)
        const index = {}
        for (const item of manifest) {
          const filePath = join(dir, `${item.file}.md`)
          this.addWatchFile(filePath)
          index[item.slug] = (await renderFile(filePath)).text
        }
        return `export default ${JSON.stringify(index)}`
      }

      const [file, query = ''] = id.split('?')
      if (file.endsWith('.md') && new URLSearchParams(query).has(ARTICLE_QUERY.slice(1))) {
        this.addWatchFile(file)
        const { html, toc } = await renderFile(file)
        return `export default ${JSON.stringify({ html, toc })}`
      }
    },

    configureServer(server) {
      const invalidate = file => {
        const normalized = String(file || '').replace(/\\/g, '/')
        if (!normalized.includes('/content/articles/') || !normalized.endsWith('.md')) return
        for (const id of [RESOLVED_MANIFEST, RESOLVED_SEARCH]) {
          const mod = server.moduleGraph.getModuleById(id)
          if (mod) server.moduleGraph.invalidateModule(mod)
        }
        server.ws.send({ type: 'full-reload' })
      }

      server.watcher.add(articlesDir())
      server.watcher.on('add', invalidate)
      server.watcher.on('change', invalidate)
      server.watcher.on('unlink', invalidate)
    },
  }
}
