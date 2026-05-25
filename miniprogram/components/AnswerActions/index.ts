/**
 * AnswerActions Component — Copy & Regenerate buttons below AI answer
 */

Component({
  properties: {
    messageId: { type: String, value: '' },
  },

  methods: {
    onCopy(): void {
      this.triggerEvent('copy', { messageId: this.properties.messageId })
    },

    onRegenerate(): void {
      this.triggerEvent('regenerate', { messageId: this.properties.messageId })
    },
  },
})
