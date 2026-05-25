/**
 * sessionStore — Conversation & message state management
 * Exported as a Behavior for Page/Component mixin.
 */

import type { ChatMessage, MessageRole } from '../types/message'
import type { ConversationBrief } from '../types/api'
import type { SessionState } from '../types/store'

const defaultState: SessionState = {
  currentConversationId: null,
  conversations: [],
  messages: [],
  loadingHistory: false,
  hasMoreHistory: true,
  nextCursor: null,
  totalMessages: 0,
}

let nextMsgSeq = 1000

function generateId(): string {
  return `msg_${Date.now()}_${nextMsgSeq++}`
}

export function createSessionBehavior(): Behavior.BehaviorInstance {
  return Behavior({
    data: { ...defaultState },

    /* ---- Conversations ---- */

    /** Create a new conversation */
    async createConversation(
      this: WechatMiniprogram.Page.IPage & ThisTypedBehavior,
    ): Promise<string> {
      // TODO: POST /conversations
      const id = `conv_${Date.now()}`
      this.setData({
        currentConversationId: id,
        conversations: [{ id, title: '新对话', updatedAt: Date.now() }],
        messages: [],
      })
      return id
    },

    /** Load conversation list with pagination */
    async loadConversations(
      this: WechatMiniprogram.Page.IPage & ThisTypedBehavior,
      page = 1,
    ): Promise<void> {
      // TODO: GET /conversations?page=${page}&limit=${PAGE_SIZE}
      // Placeholder: no-op for now
    },

    /** Select a conversation by ID */
    selectConversation(
      this: WechatMiniprogram.Page.IPage & ThisTypedBehavior,
      id: string,
    ): void {
      this.setData({
        currentConversationId: id,
        messages: [],
        loadingHistory: false,
        hasMoreHistory: true,
        nextCursor: null,
      })
    },

    /** Rename a conversation */
    renameConversation(
      this: WechatMiniprogram.Page.IPage & ThisTypedBehavior,
      id: string,
      title: string,
    ): void {
      const conversations = (this.data.conversations as ConversationBrief[]).map((c) =>
        c.id === id ? { ...c, title } : c,
      )
      this.setData({ conversations })
    },

    /** Delete a conversation */
    deleteConversation(this: WechatMiniprogram.Page.IPage & ThisTypedBehavior, id: string): boolean {
      const conversations = (this.data.conversations as ConversationBrief[]).filter((c) => c.id !== id)
      this.setData({ conversations })
      return conversations.length > 0
    },

    /* ---- Messages ---- */

    /** Load message history for a conversation */
    async loadMessages(
      this: WechatMiniprogram.Page.IPage & ThisTypedBehavior,
      _conversationId: string,
    ): Promise<void> {
      // TODO: GET /conversations/:id/messages?before=&limit=20
      // Placeholder: empty for now
    },

    /** Add a user message to the list (optimistic UI) */
    addUserMessage(
      this: WechatMiniprogram.Page.IPage & ThisTypedBehavior,
      content: string,
      conversationId: string,
      thinkingEnabled: boolean,
    ): string {
      const msg: ChatMessage = {
        id: generateId(),
        role: 'user',
        blocks: [
          {
            type: 'content',
            text: content.trim(),
            status: 'done',
          },
        ],
        createdAt: Date.now(),
        status: 'done',
        parentId: undefined,
      }
      const prev = this.data.messages as ChatMessage[]
      this.setData({ messages: [...prev, msg] })
      return msg.id
    },

    /** Add an assistant placeholder message ready for streaming */
    addAssistantPlaceholder(
      this: WechatMiniprogram.Page.IPage & ThisTypedBehavior,
      parentId: string,
      conversationId: string,
    ): string {
      const msg: ChatMessage = {
        id: generateId(),
        role: 'assistant',
        blocks: [],
        createdAt: Date.now(),
        status: 'streaming',
        parentId,
        replacedBy: undefined,
      }
      const prev = this.data.messages as ChatMessage[]
      this.setData({ messages: [...prev, msg] })
      return msg.id
    },

    /** Append delta text to the latest assistant block(s) */
    appendToBlocks(
      this: WechatMiniprogram.Page.IPage & ThisTypedBehavior,
      blockType: string,
      delta: string,
    ): void {
      const messages = [...(this.data.messages as ChatMessage[])]
      const lastIdx = messages.length - 1
      if (lastIdx < 0) return

      const lastMsg = messages[lastIdx]
      if (lastMsg.role !== 'assistant') return

      // Find existing block of same type or create new one
      let block = lastMsg.blocks.find((b) => b.type === blockType)
      if (!block) {
        block = { type: blockType as any, text: '', status: 'thinking' }
        lastMsg.blocks.push(block)
      }
      block.text += delta
      block.status = 'thinking'

      this.setData({ messages })
    },

    /** Mark the last assistant message as done and set block status */
    markLastMessageDone(this: WechatMiniprogram.Page.IPage & ThisTypedBehavior): void {
      const messages = [...(this.data.messages as ChatMessage[])]
      const lastIdx = messages.length - 1
      if (lastIdx < 0) return

      const msg = messages[lastIdx]
      if (msg.role !== 'assistant') return

      msg.status = 'done'
      msg.blocks.forEach((b) => {
        b.status = 'done'
      })

      this.setData({ messages })
    },

    /** Remove the last assistant message (regenerate) */
    removeLastAssistant(this: WechatMiniprogram.Page.IPage & ThisTypedBehavior): void {
      const messages = [...(this.data.messages as ChatMessage[])].reverse()
      const kept = messages.filter((m) => m.role !== 'assistant' || m.status !== 'streaming')
      this.setData({ messages: kept.reverse() })
    },

    /** Mark a message as replaced by another (regenerate chain) */
    markReplaced(
      this: WechatMiniprogram.Page.IPage & ThisTypedBehavior,
      messageId: string,
      replacementId: string,
    ): void {
      const messages = [...(this.data.messages as ChatMessage[])]
      const idx = messages.findIndex((m) => m.id === messageId)
      if (idx >= 0) {
        messages[idx].status = 'failed'
        messages[idx].replacedBy = replacementId
      }
      this.setData({ messages })
    },
  })
}
