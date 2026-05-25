/** Message sender role */
export type MessageRole = 'user' | 'assistant' | 'system'

/** Block type emitted by the stream */
export type BlockType = 'hint' | 'reasoning' | 'content'

/** Rendering lifecycle status for a block */
export type BlockRenderStatus = 'thinking' | 'done'

/** Full chat message held in local store */
export interface ChatMessage {
  id: string                        // unique ID, prefer UUID v4 format
  role: MessageRole
  blocks: ChatBlock[]
  createdAt: number                 // ms timestamp
  status: 'pending' | 'streaming' | 'done' | 'failed'
  parentId?: string                 // triggering user message ID (for regenerate)
  replacedBy?: string               // replaces this message (regenerate chain)
}

/** A single renderable block within a message */
export interface ChatBlock {
  type: BlockType
  text: string                      // cumulative text (incremental append)
  status: BlockRenderStatus
  seq?: number                      // WS sequence number for ordering
}
