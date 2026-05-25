/**
 * MessageList Component — Renders a scrollable list of ChatMessages
 */

Component({
  properties: {
    messages: { type: Array, value: [] as any[] },
    streaming: { type: Boolean, value: false },
    anchorBottom: { type: Boolean, value: true },
    scrollId: { type: String, value: '' },
  },

  data: {
    htmlBlocks: [] as string[],
  },

  observers: {
    'messages': function (this: any, msgs: any[]) {
      // Auto-scroll to bottom on message change
      const lastId = msgs.length > 0 ? msgs[msgs.length - 1].id : ''
      this.setData({ scrollId: `msg-${lastId}`, showList: true })
    },
  },

  methods: {
    onScroll(e: WechatMiniprogram.ScrollViewOnScrollEvent): void {
      // Could track scroll position for lazy-load more history
    },

    onThinkToggle(e: WechatMiniprogram.BaseEvent): void {
      this.triggerEvent('togglethink', e.detail)
    },

    onCopyMsg(e: WechatMiniprogram.BaseEvent): void {
      this.triggerEvent('copy', e.detail)
    },

    onRegenerate(e: WechatMiniprogram.BaseEvent): void {
      this.triggerEvent('regenerate', e.detail)
    },
  },
})
