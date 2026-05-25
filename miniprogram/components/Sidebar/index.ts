/**
 * Sidebar Component — Left-edge drawer for conversation history
 */

Component({
  properties: {
    visible: { type: Boolean, value: false },
    conversations: { type: Array, value: [] as any[] },
    currentId: { type: String, value: '' },
  },

  methods: {
    onMaskTap(): void {
      this.triggerEvent('close')
    },

    onNewChat(): void {
      this.triggerEvent('newchat')
      this.triggerEvent('close')
    },

    onSelectSession(e: WechatMiniprogram.TouchEvent): void {
      const id = (e.currentTarget.dataset as unknown as { id: string }).id
      this.triggerEvent('selectsession', id)
      this.triggerEvent('close')
    },

    onDeleteConfirm(e: WechatMiniprogram.TouchEvent): void {
      const id = (e.currentTarget.dataset as unknown as { id: string }).id
      wx.showModal({
        title: '确认删除',
        content: '删除后不可恢复，确定要删除这个会话吗？',
        success: (res) => {
          if (res.confirm) {
            this.triggerEvent('confirmdel', id)
          }
        },
      })
    },

    onSettings(): void {
      wx.navigateTo({ url: '/packages/account/pages/settings/index' })
    },

    onAbout(): void {
      // TODO: Navigate to about page
    },

    /** Format timestamp to relative time */
    formatTime(timestamp: number): string {
      const now = Date.now()
      const diff = now - timestamp
      const seconds = Math.floor(diff / 1000)
      const minutes = Math.floor(seconds / 60)
      const hours = Math.floor(minutes / 60)

      if (seconds < 60) return '刚刚'
      if (minutes < 60) return `${minutes}分钟前`
      if (hours < 24) return `${hours}小时前`
      if (hours < 168) return `${Math.floor(hours / 24)}天前`
      const d = new Date(timestamp)
      return `${d.getMonth() + 1}/${d.getDate()}`
    },
  },
})
