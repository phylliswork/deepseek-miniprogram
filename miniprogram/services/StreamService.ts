/**
 * StreamService — WebSocket streaming connection manager
 * Handles connect, frame parsing, rebroadcast via callbacks,
 * race-condition guard via requestId, exponential backoff reconnection.
 */

import { createLogger } from './Logger'
import { BACKEND_WS_URL, WS_MAX_RETRIES, RECONNECT_BASE_DELAY, RECONNECT_MAX_DELAY } from '../utils/constants'
import type { StreamChunk, StreamDone, StreamError } from '../types/api'

const logger = createLogger('StreamService')

type WsFrame = { type: string; [key: string]: unknown }

export interface StreamCallbacks {
  onChunk?: (chunk: StreamChunk) => void
  onDone?: (data: StreamDone) => void
  onError?: (err: StreamError) => void
  onClose?: () => void
}

export interface StreamConnectParams {
  conversationId: string
  content: string
  thinkingEnabled: boolean
  model?: string
}

class StreamService {
  private socketTask: WechatMiniprogram.SocketTask | null = null
  private buffer = ''                       // incomplete-frame buffer
  private requestIdCounter = 0
  private maxRetries = WS_MAX_RETRIES
  private reconnectionRetries = 0
  private isAborted = false

  // Callbacks registered by caller
  private _onChunk?: (chunk: StreamChunk) => void
  private _onDone?: (data: StreamDone) => void
  private _onError?: (err: StreamError) => void
  private _onClose?: () => void

  /** Register event listeners once at init time */
  on(event: 'chunk', handler: (chunk: StreamChunk) => void): void
  on(event: 'done', handler: (data: StreamDone) => void): void
  on(event: 'error', handler: (err: StreamError) => void): void
  on(event: 'close', handler: () => void): void
  on(
    event: string,
    handler: ((chunk: StreamChunk) => void) | ((data: StreamDone) => void) | ((err: StreamError) => void) | (() => void),
  ): void {
    switch (event) {
      case 'chunk':
        this._onChunk = handler as (chunk: StreamChunk) => void
        break
      case 'done':
        this._onDone = handler as (data: StreamDone) => void
        break
      case 'error':
        this._onError = handler as (err: StreamError) => void
        break
      case 'close':
        this._onClose = handler as () => void
        break
    }
  }

  /** Build a WebSocket URL with query parameters for auth + session */
  private buildUrl(params: StreamConnectParams, requestId: number): string {
    const token = wx.getStorageSync('token')
    const sep = BACKEND_WS_URL.includes('?') ? '&' : '?'
    return `${BACKEND_WS_URL}/chat/stream${sep}token=${encodeURIComponent(token || '')}&conversation_id=${encodeURIComponent(params.conversationId)}&thinking=${params.thinkingEnabled ? 1 : 0}&model=${encodeURIComponent(params.model || '')}&request_id=${requestId}`
  }

  /** Establish stream connection; returns current requestId for race-guarding */
  connect(params: StreamConnectParams): string {
    this.isAborted = false
    this.reconnectionRetries = 0
    const requestId = ++this.requestIdCounter
    logger.info('[WS] connecting...', requestId)

    const url = this.buildUrl(params, requestId)
    this.socketTask = wx.connectSocket({
      url,
      protocols: ['stream-v1'],
    })

    // ── Message handler (frame parser) ────────────────────────────
    this.socketTask.onMessage((raw) => this.handleRawMessage(raw, requestId))

    // ── Close handler (reconnect or error) ────────────────────────
    this.socketTask.onClose(() => {
      logger.info('[WS] closed', requestId)
      if (!this.isAborted && this.reconnectionRetries < this.maxRetries) {
        this.scheduleReconnect(params, requestId)
      } else {
        this._onError?.({
          type: 'error',
          code: 'CONNECTION_CLOSED',
          message: '连接断开，请检查网络',
        })
        this._onClose?.()
      }
    })

    // ── Error handler ─────────────────────────────────────────────
    this.socketTask.onError((err) => {
      logger.error('[WS] error:', err.errMsg)
      this._onError?.({
        type: 'error',
        code: 'WS_ERROR',
        message: err.errMsg || 'WebSocket 错误',
      })
    })

    // ── Open → send start frame ───────────────────────────────────
    this.socketTask.onOpen(() => {
      logger.info('[WS] opened', requestId)
      this.sendStart(params, requestId)
    })

    return String(requestId)
  }

  /** Send a "start" frame over the established socket */
  private sendStart(params: StreamConnectParams, requestId: number): void {
    const frame = {
      type: 'start',
      requestId: String(requestId),
      conversationId: params.conversationId,
      content: params.content,
      thinkingEnabled: params.thinkingEnabled,
      model: params.model,
    }
    logger.debug('[WS] sending start:', JSON.stringify(frame).slice(0, 200))
    this.socketTask?.sendSocketMessage({ data: JSON.stringify(frame) })
  }

  /** Stop / abort the current stream */
  stop(requestId?: string): void {
    this.isAborted = true
    if (this.socketTask) {
      this.socketTask.sendSocketMessage({
        data: JSON.stringify({ type: 'abort', requestId: requestId ?? undefined }),
      })
    }
    this.socketTask?.close()
    this.socketTask = null
    logger.info('[WS] stopped')
  }

  /* ===== Private helpers ===== */

  /** Handle raw WS message: buffer incomplete frames, parse lines, dispatch */
  private handleRawMessage(raw: string | ArrayBuffer, expectedRequestId: number): void {
    const text = typeof raw === 'string' ? raw : arrayBufferToString(raw)
    this.buffer += text

    // Split by newline, keep incomplete last chunk in buffer
    const lines = this.buffer.split('\n')
    this.buffer = lines.pop() ?? ''

    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed) continue

      try {
        const frame = JSON.parse(trimmed) as WsFrame
        const frameReqId = Number(frame.requestId ?? 0)

        // Race-condition guard: ignore stale requestId
        if (frameReqId !== 0 && frameReqId !== expectedRequestId) {
          logger.debug('[WS] dropping stale frame', frameReqId, '!=', expectedRequestId)
          continue
        }

        switch (frame.type) {
          case 'chunk':
            this._onChunk?.(frame as unknown as StreamChunk)
            break
          case 'done':
            this._onDone?.(frame as unknown as StreamDone)
            break
          case 'error':
            this._onError?.(frame as unknown as StreamError)
            break
        }
      } catch (_e) {
        // Malformed frame: log only in dev
        logger.warn('[WS] frame parse failed', trimmed.slice(0, 200))
      }
    }
  }

  /** Schedule an exponential-backoff reconnect attempt */
  private scheduleReconnect(params: StreamConnectParams, requestId: number): void {
    this.reconnectionRetries++
    const delay = Math.min(
      RECONNECT_BASE_DELAY * Math.pow(2, this.reconnectionRetries - 1),
      RECONNECT_MAX_DELAY,
    )
    logger.info(`[WS] reconnecting in ${delay}ms (attempt ${this.reconnectionRetries})`)
    setTimeout(() => {
      if (!this.isAborted) {
        // Reconnect creates a new requestId (incremented inside connect())
        this.connect(params)
      }
    }, delay)
  }
}

/** Convert ArrayBuffer to string */
function arrayBufferToString(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf)
  let result = ''
  for (let i = 0; i < bytes.length; i++) {
    result += String.fromCharCode(bytes[i])
  }
  return result
}

export { StreamService }
export default StreamService
