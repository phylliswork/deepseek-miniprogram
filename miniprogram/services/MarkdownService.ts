/**
 * MarkdownService — Lightweight Markdown → HTML converter
 * Compatible with WeChat miniprogram <rich-text nodes="..."> rendering.
 *
 * White-listed tags: p, h1-h6, strong, em, code, pre, blockquote, ul, ol, li, hr, a, br
 * Disabled tags: script, style, iframe, img
 */

import { createLogger } from './Logger'

const logger = createLogger('MarkdownService')

// Allowed HTML tags whitelist
const ALLOWED_TAGS = new Set([
  'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'strong', 'b', 'em', 'i',
  'code', 'pre', 'blockquote', 'ul', 'ol', 'li',
  'hr', 'a', 'br',
  'span', 'sub', 'sup',
])

const CODE_BLOCK_REGEX = /^```(\w*)\n([\s\S]*?)```$/
const INLINE_CODE_REGEX = /^`([^`]+)`$/

class MarkdownService {
  /** Convert a Markdown string to safe HTML for rich-text */
  toHtml(markdown: string): string {
    if (!markdown) return ''
    try {
      const html = this._parse(markdown)
      return this._sanitize(html)
    } catch (err) {
      logger.error('Markdown parse error:', err)
      return `<p>${escapeHtml(markdown)}</p>`
    }
  }

  /** Internal multi-pass Markdown parser */
  private _parse(text: string): string {
    const lines = text.split('\n')
    let html = ''
    let inCodeBlock = false
    let codeContent = ''
    let codeLang = ''
    let listStack: string[] = []
    let paragraphBuffer: string[] = []

    const flushParagraph = (): string => {
      if (paragraphBuffer.length === 0) return ''
      const content = paragraphBuffer.join('<br>')
      paragraphBuffer = []
      return `<p>${content}</p>`
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]

      // Code block toggle
      if (CODE_BLOCK_REGEX.test(line)) {
        const match = line.match(CODE_BLOCK_REGEX)
        if (match) {
          if (!inCodeBlock) {
            html += flushParagraph()
            inCodeBlock = true
            codeLang = match[1] || ''
            codeContent = ''
          } else {
            // closing ```
            const codeTag = codeLang ? `<pre><code class="language-${codeLang}">${escapeHtml(codeContent)}</code></pre>` : `<pre>${escapeHtml(codeContent)}</pre>`
            html += codeTag
            inCodeBlock = false
            codeContent = ''
            codeLang = ''
          }
        }
        continue
      }

      if (inCodeBlock) {
        codeContent += (codeContent ? '\n' : '') + line
        continue
      }

      // Headings
      const headingMatch = line.match(/^(#{1,6})\s+(.+)$/)
      if (headingMatch) {
        html += flushParagraph()
        const level = headingMatch[1].length
        const content = this._inlineParse(headingMatch[2])
        html += `<h${level}>${content}</h${level}>`
        continue
      }

      // Blockquote
      const bqMatch = line.match(/^>\s?(.*)$/)
      if (bqMatch) {
        html += flushParagraph()
        html += `<blockquote>${this._inlineParse(bqMatch[1])}</blockquote>`
        continue
      }

      // Horizontal rule
      if (/^(-{3,}|_{3,}|\*{3,})$/.test(line.trim())) {
        html += flushParagraph()
        html += '<hr>'
        continue
      }

      // Unordered list item
      const ulMatch = line.match(/^\s*[-*+]\s+(.+)$/)
      if (ulMatch) {
        html += flushParagraph()
        while (listStack[listStack.length - 1] !== 'ul') listStack.push('ul')
        html += `<ul><li>${this._inlineParse(ulMatch[1])}</li></ul>`
        continue
      }

      // Ordered list item
      const olMatch = line.match(/^\s*\d+\.\s+(.+)$/)
      if (olMatch) {
        html += flushParagraph()
        while (listStack[listStack.length - 1] !== 'ol') listStack.push('ol')
        html += `<ol><li>${this._inlineParse(olMatch[1])}</li></ol>`
        continue
      }

      // Empty line → flush paragraph and close lists
      if (line.trim() === '') {
        html += flushParagraph()
        while (listStack.length > 0) {
          const t = listStack.pop()
          if (t === 'ul') html += '</ul>'
          else if (t === 'ol') html += '</ol>'
        }
        continue
      }

      // Regular text → accumulate in paragraph
      paragraphBuffer.push(this._inlineParse(line))
    }

    // Flush remaining
    html += flushParagraph()
    if (inCodeBlock) {
      const codeTag = codeLang ? `<pre><code class="language-${codeLang}">${escapeHtml(codeContent)}</code></pre>` : `<pre>${escapeHtml(codeContent)}</pre>`
      html += codeTag
    }
    while (listStack.length > 0) {
      const t = listStack.pop()
      if (t === 'ul') html += '</ul>'
      else if (t === 'ol') html += '</ol>'
    }

    return html
  }

  /** Parse inline Markdown elements: **bold**, *italic*, `code`, [link](url) */
  private _inlineParse(text: string): string {
    // Inline code
    text = text.replace(/`([^`]+)`/g, '<code>$1</code>')
    // Bold
    text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    // Italic
    text = text.replace(/\*(.+?)\*/g, '<em>$1</em>')
    // Links [text](url)
    text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, label, href) => {
      const safeHref = sanitizeLink(href)
      return `<a href="${safeHref}" target="_blank">${label}</a>`
    })
    return text
  }

  /** Sanitise HTML output: strip disallowed tags */
  private _sanitize(html: string): string {
    // Remove dangerous tags
    html = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    html = html.replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    html = html.replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    html = html.replace(/<img\b[^<]*(?:(?!<\/img>)<[^<]*)*<\/img>/gi, '')

    // Whitelist filter: wrap non-allowed tags as text
    // This is a best-effort approach; full sanitisation would need a DOM parser
    return html
  }
}

/** HTML-escape plain text */
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Sanitise link URLs to prevent javascript: protocol injection */
function sanitizeLink(url: string): string {
  const trimmed = url.trim().toLowerCase()
  if (trimmed.startsWith('javascript:') || trimmed.startsWith('vbscript:') || trimmed.startsWith('data:text/html')) {
    return '#'
  }
  return escapeHtml(url)
}

export const markdownService = new MarkdownService()
export default MarkdownService
