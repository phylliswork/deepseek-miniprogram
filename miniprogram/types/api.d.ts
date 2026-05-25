// API request/response type definitions

/** Stream WebSocket start request */
export interface StreamRequest {
  type: 'start' | 'abort'
  conversationId?: string
  content?: string
  thinkingEnabled?: boolean
  model?: string
  parentId?: string
  requestId?: string
}

/** One chunk in a stream */
export interface StreamChunk {
  type: 'chunk'
  requestId: string
  blockType: 'hint' | 'reasoning' | 'content'
  delta: string
  conversationId: string
  messageId?: string
  seq: number
}

/** Stream finished signal */
export interface StreamDone {
  type: 'done'
  requestId: string
  conversationId: string
  messageId: string
  stopReason?: 'end_turn' | 'max_tokens' | 'error'
}

/** Error frame from WS */
export interface StreamError {
  type: 'error'
  code: string
  message: string
  requestId?: string
}

/** Generic HTTP response envelope */
export interface ApiResponse<T> {
  code: number
  data: T
  message?: string
}

/** Login response from /auth/mp-login */
export interface LoginResponse {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

/** Brief conversation metadata for list display */
export interface ConversationBrief {
  id: string
  title: string
  updatedAt: number
}

/** Message item returned by backend (not streamed) */
export interface MessageItem {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  createdAt: number
  conversationId: string
}

/** Pagination response for messages */
export interface MessagesResponse {
  prevCursor: string | null
  nextCursor: string | null
  messages: MessageItem[]
}

/** Conversation detail response */
export interface ConversationDetail {
  id: string
  title: string
  createdAt: number
  updatedAt: number
  messages: MessageItem[]
}

/** Create conversation request body */
export interface CreateConversationBody {
  title?: string
}

/** Rename conversation request body */
export interface RenameConversationBody {
  title: string
}

/** Feedback request */
export interface FeedbackRequest {
  messageId: string
  score: 1 | -1
  reason?: string
}
