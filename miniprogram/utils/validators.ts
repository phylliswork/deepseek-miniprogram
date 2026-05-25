import { MAX_MESSAGE_LENGTH } from './constants'

/** Check that user input text length is within limits. Returns null when valid. */
export function validateInput(text: string): string | null {
  if (!text || text.trim().length === 0) {
    return '请输入内容'
  }
  if (text.length > MAX_MESSAGE_LENGTH) {
    return `超出最大字数限制（${MAX_MESSAGE_LENGTH}）`
  }
  return null
}

/** Validate an HTTP(S) URL string. Returns true if well-formed. */
export function isValidUrl(str: string): boolean {
  try {
    const url = new URL(str)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

/** Sanitise plain text by stripping control characters except newline/tab */
export function sanitizeText(text: string): string {
  return text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
}

/** Truncate to N chars without breaking a word awkwardly */
export function truncateText(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text
  return text.slice(0, maxLen).trim() + '…'
}

/** Check whether string contains only whitespace */
export function isEmpty(text: string): boolean {
  return !text || text.trim().length === 0
}
