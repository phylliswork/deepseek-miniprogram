import { ChatMessage, BlockType, BlockRenderStatus } from './message'
import { ConversationBrief } from './api'

/* ========== User Store State ========== */
export interface UserProfile {
  userId: string
  nickname: string
  avatarUrl: string
  isMember: boolean
}

export interface UserState {
  token: string | null
  refreshToken: string | null
  profile: UserProfile | null
  isLoggedIn: boolean
  loginPending: boolean
}

/* ========== Session Store State ========== */
export interface SessionState {
  currentConversationId: string | null
  conversations: ConversationBrief[]
  messages: ChatMessage[]
  loadingHistory: boolean
  hasMoreHistory: boolean
  nextCursor: string | null
  totalMessages: number
}

/* ========== Stream Store State ========== */
export interface StreamState {
  status: 'idle' | 'connecting' | 'streaming' | 'stopped' | 'error'
  error: { code: string; message: string } | null
  lastRequestId: string | null
  elapsedMs: number
  thinkingEnabled: boolean
}

/* ========== Aggregate Stores ========== */
export interface AllStores {
  user: UserState
  session: SessionState
  stream: StreamState
}
