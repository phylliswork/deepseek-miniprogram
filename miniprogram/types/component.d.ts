import { ChatMessage } from './message'

/* ========== Sidebar Props & Events ========== */
export interface SidebarProps {
  visible: boolean
  conversations: Array<{ id: string; title: string; updatedAt: number }>
  currentId: string
  isLoggedIn: boolean
}

export interface SidebarEvents {
  newChat: () => void
  selectSession: (id: string) => void
  confirmDelete: (id: string) => void
}

/* ========== Composer Props & Events ========== */
export interface ComposerProps {
  value: string
  disabled: boolean
  sending: boolean
  placeholder: string
  maxLength: number
  thinkingEnabled: boolean
}

export interface ComposerEvents {
  send: () => void
  stop: () => void
  updateValue: (value: string) => void
  toggleThinking: () => void
}

/* ========== ThinkBlock Props & Events ========== */
export interface ThinkBlockProps {
  text: string
  status: 'thinking' | 'done'
  stepCount?: number
  defaultCollapsed?: boolean
}

export interface ThinkBlockEvents {
  toggle: (collapsed: boolean) => void
}

/* ========== MessageList Props & Events ========== */
export interface MessageListProps {
  messages: ChatMessage[]
  streaming: boolean
  anchorBottom: boolean
  scrollId: string
}

export interface MessageListEvents {
  scrollToBottom: () => void
}

/* ========== AnswerActions Props & Events ========== */
export interface AnswerActionsProps {
  messageId: string
}

export interface AnswerActionsEvents {
  copy: (messageId: string) => void
  regenerate: (messageId: string) => void
}

/* ========== EmptyState Props & Events ========== */
export interface EmptyStateProps {
  slogan: string
  suggestions: Array<{ label: string; query: string }>
}

export interface EmptyStateEvents {
  selectSuggestion: (query: string) => void
}

/* ========== LoadingSkeleton Props ========== */
export interface LoadingSkeletonProps {
  lines: number
}

/* ========== ErrorRetry Props & Events ========== */
export interface ErrorRetryProps {
  message: string
  code: string
}

export interface ErrorRetryEvents {
  retry: () => void
}
