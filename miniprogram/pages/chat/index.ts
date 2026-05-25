/**
 * Chat Page — Orchestrates components, stores, and services for the core chat experience.
 * Thin shell that binds UI events to store methods and service calls.
 */

import type { ChatMessage, BlockType } from '../../types/message'
import { createLogger } from '../../services/Logger'
import { markdownService } from '../../services/MarkdownService'
import { createUserBehavior } from '../../stores/userStore'
import { createSessionBehavior } from '../../stores/sessionStore'
import { createStreamBehavior } from '../../stores/streamStore'
import StreamService, { type StreamConnectParams, type StreamChunk, type StreamDone, type StreamError } from '../../services/StreamService'
import { sessionService } from '../../services/SessionService'
import { http } from '../../services/HttpService'
import { validateInput, sanitizeText, truncateText } from '../../utils/validators'
import { THINKING_ENABLED_KEY } from '../../utils/constants'

const logger = createLogger('ChatPage')
const streamSvc = new StreamService()

// Register WS callbacks once
streamSvc.on('chunk', thisWrap((chunk: StreamChunk) => handleChunk(chunk)))
streamSvc.on('done', thisWrap((data: StreamDone) => handleDone(data)))
streamSvc.on('error', thisWrap((err: StreamError) => handleError(err)))
streamSvc.on('close', thisWrap(() => handleClose()))

function thisWrap<T extends (...args: any[]) => void>(fn: T): T {
  return fn as unknown as T
}

Page({
  // Mix in all three store behaviors
  behaviors: [createUserBehavior(), createSessionBehavior(), createStreamBehavior()],

  data: {
    sidebarVisible: false,
    inputValue: '',
    currentTitle: '',
    scrollTargetId: '',
    placeholder: '输入你的问题...',
    suggestions: [
      { label: '写一首诗', query: '请写一首关于春天的诗' },
      { label: '代码调试', query: '帮我检查这段代码有没有bug：\nfunction add(a, b) { return a - b; }' },
      { label: '文案创作', query: '帮我写一段产品发布会的开场白' },
      { label: '翻译', query: '把这句话翻译成英文：技术是为了解决问题，而不是制造复杂性。' },
    ],
    thinkingEnabled: false,
    isStreaming: false,
  },

  private _currentRequestId: string | null,
  private _conversationId: string | null,
  private _pendingContent: string | null, // save content to retry on reconnect

  onLoad(): void {
    // Restore thinking preference
    const saved = wx.getStorageSync(THINKING_ENABLED_KEY)
    if (saved != null) {
      this.setData({ thinkingEnabled: !!saved })
    }
  },

  onShow(): void {
    // Refresh conversation list on each show
    this._loadConversations()
    if (this.data.currentConversationId) {
      this._loadMessages(this.data.currentConversationId)
    }
  },

  /* ===== Sidebar ===== */

  toggleSidebar(): void {
    this.setData({ sidebarVisible: !this.data.sidebarVisible })
  },

  hideSidebar(): void {
    this.setData({ sidebarVisible: false })
  },

  async onNewChat(): Promise<void> {
    try {
      await this.createSession()
      this.hideSidebar()
    } catch (err) {
      console.error('[Chat] new chat failed:', err)
      wx.showToast({ title: '新建失败', icon: 'error' })
    }
  },

  onSelectSession(e: WechatMiniprogram.TouchEvent): void {
    const id = (e.currentTarget.dataset as unknown as { id: string }).id
    this.selectConversation(id)
    this.hideSidebar()
  },

  onDeleteConfirm(e: WechatMiniprogram.TouchEvent): void {
    const id = (e.currentTarget.dataset as unknown as { id: string }).id
    const remaining = this.deleteConversation(id)
    if (remaining && this.data.currentConversationId !== id) {
      wx.showToast({ title: '已删除', icon: 'success' })
    } else if (!remaining) {
      this.onNewChat()
    }
  },

  /* ===== Messaging ===== */

  onSend(): void {
    const value = this.data.inputValue.trim()
    const err = validateInput(value)
    if (err) {
      wx.showToast({ title: err, icon: 'none' })
      return
    }

    const sanitized = sanitizeText(value)

    // Ensure we have a conversation
    let convId = this.data.currentConversationId
    if (!convId) {
      convId = '' // Will be replaced by backend
    }

    // Optimistically add user message
    const msgId = this.addUserMessage(sanitized, convId || '', this.data.thinkingEnabled)

    // Add assistant placeholder
    this.addAssistantPlaceholder(msgId, convId || '')

    // Clear input
    this.setData({ inputValue: '' })

    // Scroll to bottom
    this._scrollToMsg(msgId)

    // Connect stream
    this._startStream(sanitized)
  },

  onStop(): void {
    if (this._currentRequestId) {
      streamSvc.stop(this._currentRequestId)
      this.markLastMessageDone()
      this.setData({ isStreaming: false })
      this.onStop_()
    }
  },

  onInputChange(e: WechatMiniprogram.Component.IAnyObject & { detail: { value: string } }): void {
    this.setData({ inputValue: e.detail.value })
  },

  onToggleThinking(): void {
    const next = !this.data.thinkingEnabled
    this.setData({ thinkingEnabled: next })
    wx.setStorageSync(THINKING_ENABLED_KEY, next)
    this.toggleThinking()
  },

  onSelectSuggestion(e: WechatMiniprogram.BaseEvent): void {
    const { query } = (e.detail as { query: string })
    this.setData({ inputValue: query })
    this.onSend()
  },

  onCopyMessage(e: WechatMiniprogram.BaseEvent): void {
    const { messageId } = (e.detail as { messageId: string })
    const msgs = this.data.messages as ChatMessage[]
    const msg = msgs.find((m) => m.id === messageId)
    if (!msg) return

    const fullText = msg.blocks.map((b) => b.text).join('\n\n')
    wx.setClipboardData({
      data: fullText,
      success: () => {
        wx.showToast({ title: '已复制', icon: 'success' })
      },
    })
  },

  onRegenerateMessage(e: WechatMiniprogram.BaseEvent): void {
    const { messageId } = (e.detail as { messageId: string })
    const msgs = this.data.messages as ChatMessage[]
    const idx = msgs.findIndex((m) => m.id === messageId)
    if (idx < 0) return

    // Mark old message as replaced
    const replacementId = this.addAssistantPlaceholder(messageId, this.data.currentConversationId || '')
    this.markReplaced(messageId, replacementId)

    // Re-send with same content
    if (idx > 0) {
      const parentMsg = msgs[idx - 1]
      if (parentMsg.role === 'user') {
        const content = parentMsg.blocks[0]?.text || ''
        this._startStream(content)
      }
    }
  },

  /* ===== Internal helpers ===== */

  /** Start a new WebSocket stream for a user message */
  private _startStream(content: string): void {
    const convId = this.data.currentConversationId || ''
    const params: StreamConnectParams = {
      conversationId: convId,
      content,
      thinkingEnabled: this.data.thinkingEnabled,
      model: undefined,
    }

    this._currentRequestId = streamSvc.connect(params)
    this.setData({ isStreaming: true })
    this.onConnectStart(this._currentRequestId)
    this._pendingContent = content
  },

  /** Handle incoming WS chunk */
  private _handleChunk(chunk: StreamChunk): void {
    this._onChunk(chunk)
    this.appendToBlocks(chunk.blockType, chunk.delta)
    this.setData({ isStreaming: true })

    // If first chunk received, update conversation title from backend response
    if (chunk.messageId && !this.data.currentConversationId) {
      // TODO: Save returned conversationId when available
    }
  },

  /** Handle WS done signal */
  private _handleDone(_data: StreamDone): void {
    this.markLastMessageDone()
    this.setData({ isStreaming: false })
    this.onDone()
    this._currentRequestId = null
    this._pendingContent = null

    // Load updated conversation metadata
    this._loadConversations()
  },

  /** Handle WS error */
  private _handleError(err: StreamError): void {
    this.onError(err)
    this.setData({ isStreaming: false })

    const userMsg = err.code === 'CONNECTION_CLOSED' ? '连接断开，请检查网络' : err.message
    wx.showToast({ title: userMsg, icon: 'error' })
  },

  /** Handle WS close (no reconnection possible) */
  private _handleClose(): void {
    this.setData({ isStreaming: false })
    this.reset()
    this._currentRequestId = null
  },

  /** Scroll view to a specific message */
  private _scrollToMsg(msgId: string): void {
    this.setData({ scrollTargetId: `msg-${msgId}` })
  },

  /** Load conversation list */
  private async _loadConversations(): Promise<void> {
    try {
      const list = await sessionService.listConversations()
      // Prepend new ones, keep order
      const existingIds = new Set((this.data.conversations as any[]).map((c: any) => c.id))
      const newOnes = list.filter((c) => !existingIds.has(c.id))
      const merged = [...newOnes, ...(this.data.conversations as any[])]
      this.setData({ conversations: merged })
    } catch (err) {
      logger.error('Failed to load conversations:', err)
    }
  },

  /** Load message history for a conversation */
  private async _loadMessages(conversationId: string): Promise<void> {
    try {
      const resp = await sessionService.getMessages(conversationId)
      const msgs: ChatMessage[] = resp.messages.map((m) => ({
        id: m.id,
        role: m.role as any,
        blocks: [{ type: 'content' as BlockType, text: m.content, status: 'done' }],
        createdAt: m.createdAt,
        status: 'done' as const,
      }))
      this.setData({ messages: msgs.reverse(), loadingHistory: false })
    } catch (err) {
      logger.error('Failed to load messages:', err)
      this.setData({ loadingHistory: false })
    }
  },

  onUnload(): void {
    // Clean up stream on page destroy
    if (this._currentRequestId) {
      streamSvc.stop(this._currentRequestId)
    }
  },
})

// Exposed handler closures bound to stream callbacks
function handleChunk(chunk: StreamChunk): void {
  const pages = getCurrentPages()
  if (pages.length === 0) return
  const page = pages[pages.length - 1] as any
  if (typeof page._handleChunk === 'function') page._handleChunk(chunk)
}

function handleDone(data: StreamDone): void {
  const pages = getCurrentPages()
  if (pages.length === 0) return
  const page = pages[pages.length - 1] as any
  if (typeof page._handleDone === 'function') page._handleDone(data)
}

function handleError(err: StreamError): void {
  const pages = getCurrentPages()
  if (pages.length === 0) return
  const page = pages[pages.length - 1] as any
  if (typeof page._handleError === 'function') page._handleError(err)
}

function handleClose(): void {
  const pages = getCurrentPages()
  if (pages.length === 0) return
  const page = pages[pages.length - 1] as any
  if (typeof page._handleClose === 'function') page._handleClose()
}
