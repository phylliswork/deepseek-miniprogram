/**
 * Composer Component — Input area with textarea + send/stop + thinking toggle
 */

Component({
  properties: {
    value: { type: String, value: '' },
    disabled: { type: Boolean, value: false },
    sending: { type: Boolean, value: false },
    placeholder: { type: String, value: '输入你的问题...' },
    maxLength: { type: Number, value: 4000 },
    thinkingEnabled: { type: Boolean, value: false },
  },

  data: {
    charCount: 0,
    hasValue: false,
    keyboardVisible: false,
  },

  observers: {
    'value': function (this: any, val: string) {
      this.setData({ charCount: (val ?? '').length, hasValue: !!(val && val.trim().length > 0) })
    },
  },

  methods: {
    onInput(e: WechatMiniprogram.Component.IAnyObject & { detail: { value: string } }): void {
      const val = e.detail.value
      this.triggerEvent('update:value', val)
    },

    onFocus(): void {
      this.setData({ keyboardVisible: true })
    },

    onBlur(): void {
      // Delay to avoid immediate re-close after scroll-to-bottom
      setTimeout(() => {
        this.setData({ keyboardVisible: false })
      }, 200)
    },

    /** Send message handler */
    onSend(): void {
      if (!this.data.hasValue || this.data.disabled) return
      this.triggerEvent('send')
    },

    /** Stop streaming handler */
    onStop(): void {
      if (!this.data.sending) return
      this.triggerEvent('stop')
    },

    /** Toggle thinking mode */
    onToggleThinking(): void {
      if (this.data.disabled) return
      this.triggerEvent('toggle:thinking')
    },
  },
})
