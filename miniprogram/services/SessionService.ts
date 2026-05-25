/**
 * SessionService — REST API calls for conversations & messages
 */

import { createLogger } from './Logger'
import { http } from './HttpService'
import { PAGE_SIZE } from '../utils/constants'
import type {
  ConversationBrief,
  ConversationDetail,
  CreateConversationBody,
  MessagesResponse,
  RenameConversationBody,
} from '../types/api'

const logger = createLogger('SessionService')

class SessionService {
  /** List conversations with pagination */
  async listConversations(page = 1): Promise<ConversationBrief[]> {
    logger.info('listConversations', page)
    const resp = await http.get<{ total: number; list: ConversationBrief[] }>(
      `/conversations?page=${page}&limit=${PAGE_SIZE}`,
    )
    return resp.list
  }

  /** Create a new conversation */
  async createConversation(title?: string): Promise<{ id: string; title: string }> {
    logger.info('createConversation', title)
    const body: CreateConversationBody = {}
    if (title) body.title = title
    return http.post('/conversations', body)
  }

  /** Get conversation detail by ID */
  async getConversation(id: string): Promise<ConversationDetail> {
    logger.info('getConversation', id)
    return http.get<ConversationDetail>(`/conversations/${encodeURIComponent(id)}`)
  }

  /** Rename a conversation */
  async renameConversation(id: string, title: string): Promise<{ id: string; title: string }> {
    logger.info('renameConversation', id, title)
    return http.patch(`/conversations/${encodeURIComponent(id)}`, { title } as RenameConversationBody)
  }

  /** Delete a conversation */
  async deleteConversation(id: string): Promise<{ success: boolean }> {
    logger.info('deleteConversation', id)
    return http.delete(`/conversations/${encodeURIComponent(id)}`)
  }

  /** Get message history with cursor-based pagination */
  async getMessages(
    conversationId: string,
    before?: string,
    limit = PAGE_SIZE,
  ): Promise<MessagesResponse> {
    logger.info('getMessages', conversationId, before)
    const params: Record<string, string> = { limit: String(limit) }
    if (before) params.before = before
    return http.get<MessagesResponse>(
      `/conversations/${encodeURIComponent(conversationId)}/messages`,
      params,
    )
  }
}

export const sessionService = new SessionService()
export default SessionService
